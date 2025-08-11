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

const ogerponForms = [
  { name: 'ogerpon-wellspring-mask', displayName: 'Ogerpon-Wellspring', note: 'Wellspring Mask - Grass/Water' },
  { name: 'ogerpon-hearthflame-mask', displayName: 'Ogerpon-Hearthflame', note: 'Hearthflame Mask - Grass/Fire' },
  { name: 'ogerpon-cornerstone-mask', displayName: 'Ogerpon-Cornerstone', note: 'Cornerstone Mask - Grass/Rock' }
];

async function addOgerponMasks() {
  console.log('🎭 ADDING OGERPON MASK FORMS');
  console.log('===========================\n');
  
  // Get base Ogerpon data for reference
  const { data: baseOgerpon, error: baseError } = await supabase
    .from('pokemon')
    .select('*')
    .eq('name', 'ogerpon')
    .single();
    
  if (baseError || !baseOgerpon) {
    console.log('❌ Could not find base Ogerpon');
    return;
  }
  
  console.log(`📋 Base Ogerpon: ${baseOgerpon.name} (#${baseOgerpon.pokedex_number})`);
  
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
  
  let nextId = existingForms.length > 0 ? existingForms[0].pokedex_number + 1 : 10259;
  console.log(`🔢 Starting Pokedex number: #${nextId}\n`);
  
  for (const form of ogerponForms) {
    console.log(`🔍 Processing ${form.name} (${form.note})...`);
    
    // Check if already exists
    const { data: existing, error: checkError } = await supabase
      .from('pokemon')
      .select('name, pokedex_number')
      .eq('name', form.name)
      .single();
      
    if (!checkError && existing) {
      console.log(`   ✅ ${form.name} already exists as #${existing.pokedex_number}, skipping\n`);
      continue;
    }
    
    // Fetch from PokeAPI
    try {
      console.log(`   🌐 Fetching ${form.name} from PokeAPI...`);
      const response = await fetch(`https://pokeapi.co/api/v2/pokemon/${form.name}/`);
      
      if (!response.ok) {
        console.log(`   ❌ ${form.name} not found in PokeAPI (${response.status})\n`);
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
      
      // Create Pokemon record (using base Ogerpon as template)
      const pokemonRecord = {
        name: form.name,
        display_name: form.displayName,
        pokedex_number: nextId++,
        types: types,
        base_stats: stats,
        abilities: abilities,
        height: data.height / 10, // Convert decimeters to meters
        weight: data.weight / 10, // Convert hectograms to kg
        generation: baseOgerpon.generation,
        region: baseOgerpon.region,
        evolution_chain_id: baseOgerpon.evolution_chain_id, // Same chain as base
        evolution_stage: 'mask', // Special stage for mask forms
        evolves_from: null, // It's a form change, not evolution
        evolution_conditions: { trigger: 'form_change', condition: 'mask' },
        evolution_trigger: 'form_change',
        evolution_item: form.name.includes('wellspring') ? 'wellspring-mask' :
                       form.name.includes('hearthflame') ? 'hearthflame-mask' :
                       form.name.includes('cornerstone') ? 'cornerstone-mask' : null,
        evolution_min_level: null,
        is_legendary: baseOgerpon.is_legendary,
        is_mythical: baseOgerpon.is_mythical,
        is_ultra_beast: baseOgerpon.is_ultra_beast,
        is_baby: baseOgerpon.is_baby,
        is_starter: baseOgerpon.is_starter,
        is_fossil: baseOgerpon.is_fossil,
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
        console.error(`   ❌ Error inserting ${form.name}:`, insertError);
      } else {
        console.log(`   ✅ Successfully added ${form.name}`);
      }
      
    } catch (error) {
      console.error(`   ❌ Error processing ${form.name}:`, error.message);
    }
    
    console.log(''); // Empty line for readability
  }
  
  console.log('🎉 Ogerpon mask forms addition complete!');
  
  // Verify additions and show all Ogerpon forms
  console.log('\n📋 All Ogerpon forms in database:');
  const { data: allOgerpon, error: allError } = await supabase
    .from('pokemon')
    .select('name, pokedex_number, display_name, types')
    .ilike('name', '%ogerpon%')
    .order('pokedex_number');
    
  if (!allError && allOgerpon) {
    allOgerpon.forEach(pokemon => {
      console.log(`   ✅ ${pokemon.name} (#${pokemon.pokedex_number}) - ${pokemon.types.join('/')}`);
    });
  }
}

addOgerponMasks().catch(console.error);
