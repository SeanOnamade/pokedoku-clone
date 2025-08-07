import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

const BATCH_SIZE = 25;
const MAX_POKEMON = 1010;

// Region mapping
const GENERATION_REGIONS = {
  1: 'kanto', 2: 'johto', 3: 'hoenn', 4: 'sinnoh', 5: 'unova',
  6: 'kalos', 7: 'alola', 8: 'galar', 9: 'paldea'
};

async function fetchAndInsertBatch(startId, endId) {
  const batch = [];
  
  for (let i = startId; i <= endId; i++) {
    try {
      console.log(`📥 Fetching Pokemon #${i}...`);
      
      const pokemonResponse = await fetch(`https://pokeapi.co/api/v2/pokemon/${i}`);
      if (!pokemonResponse.ok) continue;
      const pokemon = await pokemonResponse.json();
      
      const speciesResponse = await fetch(pokemon.species.url);
      if (!speciesResponse.ok) continue;
      const species = await speciesResponse.json();
      
      const generation = parseInt(species.generation.url.split('/').slice(-2, -1)[0]);
      
      const pokemonData = {
        pokedex_number: pokemon.id,
        name: pokemon.name,
        display_name: pokemon.name.includes('-') ? 
          pokemon.name.split('-').map(part => 
            part.charAt(0).toUpperCase() + part.slice(1)
          ).join('-') : 
          pokemon.name.charAt(0).toUpperCase() + pokemon.name.slice(1),
        types: pokemon.types.map(t => t.type.name),
        generation: generation,
        region: GENERATION_REGIONS[generation] || 'unknown',
        is_legendary: species.is_legendary,
        is_mythical: species.is_mythical,
        evolution_stage: 'basic', // Simplified for now
        sprite_url: pokemon.sprites.other?.['official-artwork']?.front_default || 
                    pokemon.sprites.front_default,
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
      
      batch.push(pokemonData);
      
      // Small delay between requests
      await new Promise(resolve => setTimeout(resolve, 100));
      
    } catch (error) {
      console.warn(`⚠️ Skipped Pokemon #${i}: ${error.message}`);
    }
  }
  
  // Insert batch
  if (batch.length > 0) {
    console.log(`💾 Inserting batch of ${batch.length} Pokemon...`);
    const { error } = await supabase.from('pokemon').insert(batch);
    
    if (error) {
      console.error('❌ Batch insert error:', error.message);
    } else {
      console.log(`✅ Successfully inserted ${batch.length} Pokemon`);
    }
  }
}

console.log('🚀 Starting full Pokemon migration...');
console.log(`📊 Will process Pokemon 1-${MAX_POKEMON} in batches of ${BATCH_SIZE}`);

let totalProcessed = 0;

for (let i = 1; i <= MAX_POKEMON; i += BATCH_SIZE) {
  const batchEnd = Math.min(i + BATCH_SIZE - 1, MAX_POKEMON);
  console.log(`\n📦 Processing batch ${i}-${batchEnd}...`);
  
  await fetchAndInsertBatch(i, batchEnd);
  totalProcessed = batchEnd;
  
  console.log(`📈 Progress: ${totalProcessed}/${MAX_POKEMON} (${Math.round(totalProcessed/MAX_POKEMON*100)}%)`);
  
  // Check current count
  const { count } = await supabase
    .from('pokemon')
    .select('*', { count: 'exact', head: true });
  
  console.log(`📊 Database total: ${count} Pokemon`);
  
  // Small break between batches
  await new Promise(resolve => setTimeout(resolve, 2000));
}

console.log('\n🎉 Migration completed!');

// Final count
const { count: finalCount } = await supabase
  .from('pokemon')
  .select('*', { count: 'exact', head: true });

console.log(`🎯 Final result: ${finalCount} Pokemon in database`);
console.log('✨ Your Pokedoku game is now powered by Supabase!');
