import { createClient } from '@supabase/supabase-js';
import fetch from 'node-fetch';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();
dotenv.config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

const primalReversions = [
  { name: 'kyogre-primal', baseName: 'kyogre', displayName: 'Kyogre-Primal' },
  { name: 'groudon-primal', baseName: 'groudon', displayName: 'Groudon-Primal' }
];

async function addPrimalReversions() {
  console.log('⚡ ADDING PRIMAL REVERSIONS');
  console.log('========================\n');
  
  // Get the next available ID in the 10000s range
  const { data: existingForms, error: fetchError } = await supabase
    .from('pokemon')
    .select('pokedex_number')
    .gte('pokedex_number', 10000)
    .order('pokedex_number', { ascending: false })
    .limit(1);
    
  if (fetchError) {
    console.error('❌ Error fetching existing forms:', fetchError);
    return;
  }
  
  let nextId = existingForms.length > 0 ? existingForms[0].pokedex_number + 1 : 10254;
  console.log(`🔢 Starting Pokedex number: #${nextId}`);
  
  for (const primal of primalReversions) {
    console.log(`\n🔍 Processing ${primal.name}...`);
    
    // Check if already exists
    const { data: existing, error: checkError } = await supabase
      .from('pokemon')
      .select('name')
      .eq('name', primal.name)
      .single();
      
    if (!checkError && existing) {
      console.log(`   ✅ ${primal.name} already exists, skipping`);
      continue;
    }
    
    // Get base Pokemon data for reference
    const { data: basePokemon, error: baseError } = await supabase
      .from('pokemon')
      .select('*')
      .eq('name', primal.baseName)
      .single();
      
    if (baseError || !basePokemon) {
      console.log(`   ❌ Could not find base Pokemon: ${primal.baseName}`);
      continue;
    }
    
    // Fetch Primal form data from PokeAPI
    try {
      console.log(`   🌐 Fetching ${primal.name} from PokeAPI...`);
      const response = await fetch(`https://pokeapi.co/api/v2/pokemon/${primal.name}/`);
      
      if (!response.ok) {
        console.log(`   ❌ ${primal.name} not found in PokeAPI`);
        continue;
      }
      
      const data = await response.json();
      
      // Extract data
      const types = data.types.map(t => t.type.name);
      const stats = {
        hp: data.stats.find(s => s.stat.name === 'hp').base_stat,
        attack: data.stats.find(s => s.stat.name === 'attack').base_stat,
        defense: data.stats.find(s => s.stat.name === 'defense').base_stat,
        'special-attack': data.stats.find(s => s.stat.name === 'special-attack').base_stat,
        'special-defense': data.stats.find(s => s.stat.name === 'special-defense').base_stat,
        speed: data.stats.find(s => s.stat.name === 'speed').base_stat
      };
      const bst = Object.values(stats).reduce((sum, stat) => sum + stat, 0);
      
      const abilities = data.abilities.map(a => a.ability.name);
      
      // Get species data for generation/region
      const speciesResponse = await fetch(data.species.url);
      const speciesData = await speciesResponse.json();
      const generation = parseInt(speciesData.generation.url.split('/').slice(-2, -1)[0]);
      
      // Create Pokemon record
      const pokemonRecord = {
        name: primal.name,
        display_name: primal.displayName,
        pokedex_number: nextId++,
        types: types,
        base_stats: stats,
        abilities: abilities,
        height: data.height / 10, // Convert decimeters to meters
        weight: data.weight / 10, // Convert hectograms to kg
        generation: generation,
        region: basePokemon.region, // Use base Pokemon's region
        evolution_chain_id: basePokemon.evolution_chain_id, // Same chain as base
        evolution_stage: 'primal', // Special stage for primals
        evolves_from: basePokemon.name,
        evolution_conditions: { trigger: 'primal_reversion' },
        evolution_trigger: 'primal_reversion',
        evolution_item: primal.name === 'kyogre-primal' ? 'blue-orb' : 'red-orb',
        evolution_min_level: null,
        is_legendary: true, // Primals are legendary
        is_mythical: basePokemon.is_mythical,
        is_ultra_beast: false,
        is_baby: false,
        is_starter: false,
        is_fossil: false,
        sprite_url: data.sprites?.front_default || null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      
      console.log(`   📊 Data: #${pokemonRecord.pokedex_number}, ${pokemonRecord.types.join('/')}, BST: ${bst}`);
      
      // Insert into database
      const { error: insertError } = await supabase
        .from('pokemon')
        .insert([pokemonRecord]);
        
      if (insertError) {
        console.error(`   ❌ Error inserting ${primal.name}:`, insertError);
      } else {
        console.log(`   ✅ Successfully added ${primal.name}`);
      }
      
    } catch (error) {
      console.error(`   ❌ Error processing ${primal.name}:`, error.message);
    }
  }
  
  console.log('\n🎉 Primal Reversion addition complete!');
  
  // Verify additions
  console.log('\n🔍 Verifying additions...');
  for (const primal of primalReversions) {
    const { data: added, error } = await supabase
      .from('pokemon')
      .select('name, pokedex_number, display_name, types')
      .eq('name', primal.name)
      .single();
      
    if (!error && added) {
      console.log(`   ✅ ${added.name} (#${added.pokedex_number}) - ${added.types.join('/')}`);
    } else {
      console.log(`   ❌ ${primal.name} - Not found in database`);
    }
  }
}

addPrimalReversions().catch(console.error);
