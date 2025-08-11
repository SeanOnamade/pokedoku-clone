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

// Pokemon forms to check and potentially add
const targetForms = [
  // Darmanitan Galar form
  { name: 'darmanitan-galar', displayName: 'Darmanitan-Galar', baseName: 'darmanitan-standard' },
  
  // Zacian forms
  { name: 'zacian-hero', displayName: 'Zacian-Hero', baseName: 'zacian' },
  { name: 'zacian-crowned', displayName: 'Zacian-Crowned', baseName: 'zacian' },
  
  // Zamazenta forms
  { name: 'zamazenta-hero', displayName: 'Zamazenta-Hero', baseName: 'zamazenta' },
  { name: 'zamazenta-crowned', displayName: 'Zamazenta-Crowned', baseName: 'zamazenta' },
  
  // Ogerpon forms (other than base grass)
  { name: 'ogerpon-wellspring', displayName: 'Ogerpon-Wellspring', baseName: 'ogerpon' },
  { name: 'ogerpon-hearthflame', displayName: 'Ogerpon-Hearthflame', baseName: 'ogerpon' },
  { name: 'ogerpon-cornerstone', displayName: 'Ogerpon-Cornerstone', baseName: 'ogerpon' }
];

async function checkAndAddMissingForms() {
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
  console.log(`🔢 Starting Pokedex number: #${nextId}`);
  
  const results = {
    alreadyExists: [],
    addedSuccessfully: [],
    failed: [],
    notFoundInAPI: []
  };
  
  for (const form of targetForms) {
    console.log(`\n🔍 Processing ${form.name}...`);
    
    // Check if already exists
    const { data: existing, error: checkError } = await supabase
      .from('pokemon')
      .select('name, pokedex_number')
      .eq('name', form.name)
      .single();
      
    if (!checkError && existing) {
      console.log(`   ✅ ${form.name} already exists as #${existing.pokedex_number}`);
      results.alreadyExists.push(form.name);
      continue;
    }
    
    // Try to find base Pokemon for reference (if different from the form name)
    let basePokemon = null;
    if (form.baseName && form.baseName !== form.name) {
      const { data: base, error: baseError } = await supabase
        .from('pokemon')
        .select('*')
        .eq('name', form.baseName)
        .single();
        
      if (baseError) {
        // Try without the form suffix
        const baseNameAlt = form.name.split('-')[0];
        const { data: baseAlt, error: baseErrorAlt } = await supabase
          .from('pokemon')
          .select('*')
          .eq('name', baseNameAlt)
          .single();
          
        if (!baseErrorAlt) {
          basePokemon = baseAlt;
        }
      } else {
        basePokemon = base;
      }
    }
    
    // Fetch form data from PokeAPI
    try {
      console.log(`   🌐 Fetching ${form.name} from PokeAPI...`);
      const response = await fetch(`https://pokeapi.co/api/v2/pokemon/${form.name}/`);
      
      if (!response.ok) {
        console.log(`   ❌ ${form.name} not found in PokeAPI`);
        results.notFoundInAPI.push(form.name);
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
      
      // Determine region and other properties based on the Pokemon
      let region = 'galar'; // default for most of these
      let isLegendary = false;
      let evolutionStage = 'alternate';
      let evolutionConditions = { trigger: 'form_change' };
      
      if (form.name.includes('darmanitan-galar')) {
        region = 'galar';
        evolutionStage = 'final';
        evolutionConditions = { trigger: 'evolution' };
      } else if (form.name.includes('zacian') || form.name.includes('zamazenta')) {
        region = 'galar';
        isLegendary = true;
        evolutionStage = 'alternate';
        if (form.name.includes('crowned')) {
          evolutionConditions = { trigger: 'item_use', item: form.name.includes('zacian') ? 'rusted-sword' : 'rusted-shield' };
        }
      } else if (form.name.includes('ogerpon')) {
        region = 'paldea';
        isLegendary = true;
        evolutionStage = 'alternate';
        evolutionConditions = { trigger: 'item_use', item: 'mask' };
      }
      
      // Create Pokemon record
      const pokemonRecord = {
        name: form.name,
        display_name: form.displayName,
        pokedex_number: nextId++,
        types: types,
        base_stats: stats,
        abilities: abilities,
        height: data.height / 10,
        weight: data.weight / 10,
        generation: generation,
        region: region,
        evolution_chain_id: basePokemon?.evolution_chain_id || null,
        evolution_stage: evolutionStage,
        evolves_from: basePokemon?.name || null,
        evolution_conditions: evolutionConditions,
        evolution_trigger: evolutionConditions.trigger,
        evolution_item: evolutionConditions.item || null,
        evolution_min_level: null,
        is_legendary: isLegendary,
        is_mythical: false,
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
        console.error(`   ❌ Error inserting ${form.name}:`, insertError);
        results.failed.push(form.name);
      } else {
        console.log(`   ✅ Successfully added ${form.name}`);
        results.addedSuccessfully.push(form.name);
      }
      
    } catch (error) {
      console.error(`   ❌ Error processing ${form.name}:`, error.message);
      results.failed.push(form.name);
    }
  }
  
  // Summary
  console.log('\n📊 SUMMARY:');
  console.log(`✅ Already existed: ${results.alreadyExists.length}`);
  if (results.alreadyExists.length > 0) {
    results.alreadyExists.forEach(name => console.log(`   - ${name}`));
  }
  
  console.log(`\n🎉 Successfully added: ${results.addedSuccessfully.length}`);
  if (results.addedSuccessfully.length > 0) {
    results.addedSuccessfully.forEach(name => console.log(`   - ${name}`));
  }
  
  console.log(`\n❌ Failed to add: ${results.failed.length}`);
  if (results.failed.length > 0) {
    results.failed.forEach(name => console.log(`   - ${name}`));
  }
  
  console.log(`\n🔍 Not found in API: ${results.notFoundInAPI.length}`);
  if (results.notFoundInAPI.length > 0) {
    results.notFoundInAPI.forEach(name => console.log(`   - ${name}`));
  }
  
  // Verify additions
  if (results.addedSuccessfully.length > 0) {
    console.log('\n🔍 Verifying additions...');
    for (const name of results.addedSuccessfully) {
      const { data: added, error } = await supabase
        .from('pokemon')
        .select('name, pokedex_number, display_name, types')
        .eq('name', name)
        .single();
        
      if (!error && added) {
        console.log(`   ✅ ${added.name} (#${added.pokedex_number}) - ${added.types.join('/')}`);
      }
    }
  }
}

checkAndAddMissingForms().catch(console.error);
