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

const targetPokemon = [
  // Darmanitan Galar (we checked this doesn't exist in PokeAPI)
  { name: 'darmanitan-galar', displayName: 'Darmanitan-Galar', note: 'May not exist in PokeAPI' },
  
  // Zacian forms
  { name: 'zacian', displayName: 'Zacian', note: 'Hero of Many Battles form' },
  { name: 'zacian-crowned', displayName: 'Zacian-Crowned', note: 'Crowned Sword form' },
  
  // Zamazenta forms  
  { name: 'zamazenta', displayName: 'Zamazenta', note: 'Hero of Many Battles form' },
  { name: 'zamazenta-crowned', displayName: 'Zamazenta-Crowned', note: 'Crowned Shield form' },
  
  // Ogerpon forms (we have base grass, need the others)
  { name: 'ogerpon-wellspring', displayName: 'Ogerpon-Wellspring', note: 'Wellspring Mask - Water/Grass' },
  { name: 'ogerpon-hearthflame', displayName: 'Ogerpon-Hearthflame', note: 'Hearthflame Mask - Fire/Grass' },
  { name: 'ogerpon-cornerstone', displayName: 'Ogerpon-Cornerstone', note: 'Cornerstone Mask - Rock/Grass' }
];

async function addMissingForms() {
  console.log('🔍 CHECKING AND ADDING MISSING POKEMON FORMS');
  console.log('============================================\n');
  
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
  
  let nextId = existingForms.length > 0 ? existingForms[0].pokedex_number + 1 : 10257;
  console.log(`🔢 Starting Pokedex number: #${nextId}\n`);
  
  for (const pokemon of targetPokemon) {
    console.log(`🔍 Processing ${pokemon.name} (${pokemon.note})...`);
    
    // Check if already exists
    const { data: existing, error: checkError } = await supabase
      .from('pokemon')
      .select('name, pokedex_number')
      .eq('name', pokemon.name)
      .single();
      
    if (!checkError && existing) {
      console.log(`   ✅ ${pokemon.name} already exists as #${existing.pokedex_number}, skipping\n`);
      continue;
    }
    
    // Try to fetch from PokeAPI
    try {
      console.log(`   🌐 Fetching ${pokemon.name} from PokeAPI...`);
      const response = await fetch(`https://pokeapi.co/api/v2/pokemon/${pokemon.name}/`);
      
      if (!response.ok) {
        console.log(`   ❌ ${pokemon.name} not found in PokeAPI (${response.status})\n`);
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
      
      // Determine region based on generation and specific Pokemon
      let region = 'unknown';
      if (generation <= 1) region = 'kanto';
      else if (generation === 2) region = 'johto';
      else if (generation === 3) region = 'hoenn';
      else if (generation === 4) region = 'sinnoh';
      else if (generation === 5) region = 'unova';
      else if (generation === 6) region = 'kalos';
      else if (generation === 7) region = 'alola';
      else if (generation === 8) region = 'galar';
      else if (generation === 9) region = 'paldea';
      
      // Special cases for form-specific regions
      if (pokemon.name.includes('galar')) region = 'galar';
      if (pokemon.name.includes('ogerpon')) region = 'paldea';
      
      // Determine evolution chain and other properties based on Pokemon
      let evolutionChainId = null;
      let isLegendary = false;
      let isMythical = false;
      
      if (pokemon.name.includes('zacian') || pokemon.name.includes('zamazenta')) {
        isLegendary = true;
        // Try to get base form's evolution chain
        const baseName = pokemon.name.split('-')[0];
        const { data: baseForm } = await supabase
          .from('pokemon')
          .select('evolution_chain_id')
          .eq('name', baseName)
          .single();
        if (baseForm) evolutionChainId = baseForm.evolution_chain_id;
      }
      
      if (pokemon.name.includes('ogerpon')) {
        isMythical = true;
        // Try to get base ogerpon's evolution chain
        const { data: baseOgerpon } = await supabase
          .from('pokemon')
          .select('evolution_chain_id')
          .eq('name', 'ogerpon')
          .single();
        if (baseOgerpon) evolutionChainId = baseOgerpon.evolution_chain_id;
      }
      
      if (pokemon.name.includes('darmanitan')) {
        // Try to get darmanitan-galar evolution chain from darumaka-galar
        const { data: darumaka } = await supabase
          .from('pokemon')
          .select('evolution_chain_id')
          .eq('name', 'darumaka-galar')
          .single();
        if (darumaka) evolutionChainId = darumaka.evolution_chain_id;
      }
      
      // Create Pokemon record
      const pokemonRecord = {
        name: pokemon.name,
        display_name: pokemon.displayName,
        pokedex_number: nextId++,
        types: types,
        base_stats: stats,
        abilities: abilities,
        height: data.height / 10, // Convert decimeters to meters
        weight: data.weight / 10, // Convert hectograms to kg
        generation: generation,
        region: region,
        evolution_chain_id: evolutionChainId,
        evolution_stage: pokemon.name.includes('crowned') ? 'crowned' : 
                        pokemon.name.includes('darmanitan') ? 'final' : 'alternate',
        evolves_from: pokemon.name.includes('crowned') ? pokemon.name.split('-')[0] :
                     pokemon.name.includes('darmanitan') ? 'darumaka-galar' : null,
        evolution_conditions: pokemon.name.includes('crowned') ? { trigger: 'item' } :
                             pokemon.name.includes('ogerpon') ? { trigger: 'form_change' } :
                             pokemon.name.includes('darmanitan') ? { trigger: 'level_up' } : null,
        evolution_trigger: pokemon.name.includes('crowned') ? 'use-item' :
                          pokemon.name.includes('ogerpon') ? 'form_change' :
                          pokemon.name.includes('darmanitan') ? 'level-up' : null,
        evolution_item: pokemon.name === 'zacian-crowned' ? 'rusted-sword' :
                       pokemon.name === 'zamazenta-crowned' ? 'rusted-shield' :
                       pokemon.name.includes('ogerpon') ? pokemon.name.split('-')[1] + '-mask' : null,
        evolution_min_level: pokemon.name.includes('darmanitan') ? 35 : null,
        is_legendary: isLegendary,
        is_mythical: isMythical,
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
        console.error(`   ❌ Error inserting ${pokemon.name}:`, insertError);
      } else {
        console.log(`   ✅ Successfully added ${pokemon.name}`);
      }
      
    } catch (error) {
      console.error(`   ❌ Error processing ${pokemon.name}:`, error.message);
    }
    
    console.log(''); // Empty line for readability
  }
  
  console.log('🎉 Missing forms addition complete!');
  
  // Verify additions
  console.log('\n🔍 Verifying additions...');
  for (const pokemon of targetPokemon) {
    const { data: added, error } = await supabase
      .from('pokemon')
      .select('name, pokedex_number, display_name, types')
      .eq('name', pokemon.name)
      .single();
      
    if (!error && added) {
      console.log(`   ✅ ${added.name} (#${added.pokedex_number}) - ${added.types.join('/')}`);
    } else {
      console.log(`   ❌ ${pokemon.name} - Not found in database`);
    }
  }
}

addMissingForms().catch(console.error);
