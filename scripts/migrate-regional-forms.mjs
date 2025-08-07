import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase environment variables!');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

// Known important regional forms that are commonly searched
const IMPORTANT_REGIONAL_FORMS = [
  // Galarian forms
  'slowpoke-galar', 'slowbro-galar', 'slowking-galar',
  'farfetchd-galar', 'sirfetchd',
  'weezing-galar', 'mr-mime-galar', 'mr-rime',
  'ponyta-galar', 'rapidash-galar',
  'corsola-galar', 'cursola',
  'zigzagoon-galar', 'linoone-galar', 'obstagoon',
  'meowth-galar', 'perrserker',
  'stunfisk-galar',
  'darumaka-galar', 'darmanitan-galar',
  'yamask-galar', 'runerigus',
  'articuno-galar', 'zapdos-galar', 'moltres-galar',
  
  // Alolan forms
  'rattata-alola', 'raticate-alola',
  'raichu-alola', 'sandshrew-alola', 'sandslash-alola',
  'vulpix-alola', 'ninetales-alola',
  'diglett-alola', 'dugtrio-alola',
  'meowth-alola', 'persian-alola',
  'geodude-alola', 'graveler-alola', 'golem-alola',
  'grimer-alola', 'muk-alola',
  'exeggutor-alola',
  'marowak-alola',
  
  // Hisuian forms  
  'growlithe-hisui', 'arcanine-hisui',
  'voltorb-hisui', 'electrode-hisui',
  'typhlosion-hisui', 'qwilfish-hisui', 'overqwil',
  'sneasel-hisui', 'sneasler',
  'samurott-hisui', 'lilligant-hisui',
  'zorua-hisui', 'zoroark-hisui',
  'braviary-hisui', 'sliggoo-hisui', 'goodra-hisui',
  'avalugg-hisui', 'decidueye-hisui',
  
  // Other important forms
  'meloetta-pirouette',
  'kyurem-black', 'kyurem-white',
  'necrozma-dusk', 'necrozma-dawn'
];

async function fetchPokemonData(name) {
  try {
    console.log(`📥 Fetching ${name}...`);
    
    const response = await fetch(`https://pokeapi.co/api/v2/pokemon/${name}`);
    if (!response.ok) {
      console.log(`⚠️  ${name} not found in PokeAPI`);
      return null;
    }
    
    const pokemon = await response.json();
    
    // Get species data for additional info
    let region = 'unknown';
    let generation = 1;
    
    try {
      const speciesResponse = await fetch(pokemon.species.url);
      if (speciesResponse.ok) {
        const species = await speciesResponse.json();
        generation = species.generation.url.split('/').slice(-2, -1)[0];
        
        // Determine region based on generation or form name
        if (name.includes('-galar')) region = 'galar';
        else if (name.includes('-alola')) region = 'alola'; 
        else if (name.includes('-hisui')) region = 'hisui';
        else {
          const genToRegion = {
            1: 'kanto', 2: 'johto', 3: 'hoenn', 4: 'sinnoh',
            5: 'unova', 6: 'kalos', 7: 'alola', 8: 'galar', 9: 'paldea'
          };
          region = genToRegion[generation] || 'unknown';
        }
      }
    } catch (e) {
      console.log(`⚠️  Could not fetch species data for ${name}`);
    }
    
    // Format the Pokemon data for our database
    const pokemonData = {
      pokedex_number: pokemon.id,
      name: pokemon.name,
      display_name: pokemon.name.split('-').map(part => 
        part.charAt(0).toUpperCase() + part.slice(1)
      ).join('-'),
      types: pokemon.types.map(t => t.type.name),
      generation: parseInt(generation),
      region: region,
      height: pokemon.height / 10.0, // Convert to meters
      weight: pokemon.weight / 10.0, // Convert to kg
      base_stats: {
        hp: pokemon.stats.find(s => s.stat.name === 'hp')?.base_stat || 0,
        attack: pokemon.stats.find(s => s.stat.name === 'attack')?.base_stat || 0,
        defense: pokemon.stats.find(s => s.stat.name === 'defense')?.base_stat || 0,
        special_attack: pokemon.stats.find(s => s.stat.name === 'special-attack')?.base_stat || 0,
        special_defense: pokemon.stats.find(s => s.stat.name === 'special-defense')?.base_stat || 0,
        speed: pokemon.stats.find(s => s.stat.name === 'speed')?.base_stat || 0
      },
      abilities: pokemon.abilities.map(a => a.ability.name),
      is_legendary: false, // Most regional forms are not legendary
      is_mythical: false,
      sprite_url: pokemon.sprites.other?.['official-artwork']?.front_default || 
                  pokemon.sprites.front_default || ''
    };
    
    return pokemonData;
    
  } catch (error) {
    console.error(`❌ Error fetching ${name}:`, error.message);
    return null;
  }
}

async function migrateRegionalForms() {
  console.log('🌟 Starting migration of important regional forms...');
  console.log(`📋 Will attempt to fetch ${IMPORTANT_REGIONAL_FORMS.length} regional forms`);
  
  let successful = 0;
  let failed = 0;
  let skipped = 0;
  
  for (const pokemonName of IMPORTANT_REGIONAL_FORMS) {
    try {
      // Check if this Pokemon already exists
      const { data: existing } = await supabase
        .from('pokemon')
        .select('name')
        .eq('name', pokemonName)
        .single();
      
      if (existing) {
        console.log(`⏭️  ${pokemonName} already exists, skipping`);
        skipped++;
        continue;
      }
      
      // Fetch Pokemon data
      const pokemonData = await fetchPokemonData(pokemonName);
      
      if (!pokemonData) {
        failed++;
        continue;
      }
      
      // Insert into Supabase
      const { error } = await supabase
        .from('pokemon')
        .insert([pokemonData]);
      
      if (error) {
        console.error(`❌ Error inserting ${pokemonName}:`, error.message);
        failed++;
      } else {
        console.log(`✅ Successfully added ${pokemonName}`);
        successful++;
      }
      
      // Small delay to avoid rate limiting
      await new Promise(resolve => setTimeout(resolve, 100));
      
    } catch (error) {
      console.error(`❌ Error processing ${pokemonName}:`, error.message);
      failed++;
    }
  }
  
  console.log('\n🎉 Regional forms migration completed!');
  console.log(`✅ Successfully added: ${successful}`);
  console.log(`⏭️  Already existed: ${skipped}`);
  console.log(`❌ Failed: ${failed}`);
  console.log(`📊 Total attempted: ${IMPORTANT_REGIONAL_FORMS.length}`);
}

// Run the migration
migrateRegionalForms().catch(console.error);
