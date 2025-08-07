import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

console.log('🚀 Starting Pokemon migration...');

// Fetch a few Pokemon as a test
const testPokemon = [1, 2, 3, 4, 5]; // Bulbasaur to Charmeleon

for (const id of testPokemon) {
  try {
    console.log(`📥 Fetching Pokemon #${id}...`);
    
    const response = await fetch(`https://pokeapi.co/api/v2/pokemon/${id}`);
    const pokemon = await response.json();
    
    const speciesResponse = await fetch(pokemon.species.url);
    const species = await speciesResponse.json();
    
    const pokemonData = {
      pokedex_number: pokemon.id,
      name: pokemon.name,
      display_name: pokemon.name.charAt(0).toUpperCase() + pokemon.name.slice(1),
      types: pokemon.types.map(t => t.type.name),
      generation: parseInt(species.generation.url.split('/').slice(-2, -1)[0]),
      region: 'kanto', // For now, just use kanto for gen 1
      is_legendary: species.is_legendary,
      is_mythical: species.is_mythical,
      evolution_stage: 'basic', // Simplified for now
      sprite_url: pokemon.sprites.other?.['official-artwork']?.front_default,
      height: pokemon.height / 10,
      weight: pokemon.weight / 10,
      base_stats: {
        hp: pokemon.stats.find(s => s.stat.name === 'hp')?.base_stat || 0,
        attack: pokemon.stats.find(s => s.stat.name === 'attack')?.base_stat || 0,
        defense: pokemon.stats.find(s => s.stat.name === 'defense')?.base_stat || 0,
        special_attack: pokemon.stats.find(s => s.stat.name === 'special-attack')?.base_stat || 0,
        special_defense: pokemon.stats.find(s => s.stat.name === 'special-defense')?.base_stat || 0,
        speed: pokemon.stats.find(s => s.stat.name === 'speed')?.base_stat || 0
      },
      abilities: pokemon.abilities.map(a => a.ability.name)
    };
    
    // Insert into Supabase
    const { data, error } = await supabase
      .from('pokemon')
      .insert([pokemonData]);
      
    if (error) {
      console.error(`❌ Error inserting ${pokemon.name}:`, error.message);
    } else {
      console.log(`✅ Inserted ${pokemon.name}`);
    }
    
    // Small delay to be nice to PokeAPI
    await new Promise(resolve => setTimeout(resolve, 500));
    
  } catch (error) {
    console.error(`❌ Error processing Pokemon #${id}:`, error.message);
  }
}

console.log('🎉 Test migration completed!');

// Check how many Pokemon we have now
const { count } = await supabase
  .from('pokemon')
  .select('*', { count: 'exact', head: true });

console.log(`📊 Total Pokemon in database: ${count}`);
