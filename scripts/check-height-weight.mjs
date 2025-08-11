import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

// Load environment variables from .env files
dotenv.config();
dotenv.config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials in environment variables');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkHeightWeight() {
  console.log('🔍 Checking height and weight values for specific Pokemon...\n');

  // Get some known Pokemon to check their height/weight values
  const { data: samplePokemon, error } = await supabase
    .from('pokemon')
    .select('name, pokedex_number, height, weight')
    .in('name', ['mewtwo', 'pikachu', 'charizard', 'mewtwo-mega-x', 'mewtwo-mega-y'])
    .order('pokedex_number');

  if (error) {
    console.error('❌ Error fetching Pokemon:', error);
    return;
  }

  console.log('📊 Sample Pokemon height/weight values:\n');
  
  samplePokemon.forEach(pokemon => {
    console.log(`#${pokemon.pokedex_number.toString().padStart(4, '0')}: ${pokemon.name.padEnd(20)}`);
    console.log(`   Height: ${pokemon.height} (raw database value)`);
    console.log(`   Weight: ${pokemon.weight} (raw database value)`);
    
    // Try different interpretations
    if (pokemon.height) {
      console.log(`   If decimeters -> meters: ${pokemon.height / 10}m`);
      console.log(`   If already meters: ${pokemon.height}m`);
    }
    
    if (pokemon.weight) {
      console.log(`   If hectograms -> kg: ${pokemon.weight / 10}kg`);
      console.log(`   If already kg: ${pokemon.weight}kg`);
    }
    
    console.log('');
  });

  // Let's also check what the API documentation says for some reference Pokemon
  console.log('🌐 Reference from Bulbapedia/common knowledge:');
  console.log('   Pikachu: ~0.4m height, ~6kg weight');
  console.log('   Charizard: ~1.7m height, ~90kg weight');
  console.log('   Mewtwo: ~2.0m height, ~122kg weight');
  console.log('   Mewtwo Mega X: ~2.3m height, ~127kg weight');
  console.log('   Mewtwo Mega Y: ~1.5m height, ~33kg weight');
}

checkHeightWeight().catch(console.error);
