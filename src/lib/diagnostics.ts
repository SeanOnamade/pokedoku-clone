import { getAllPokemon, convertSupabasePokemonToPokemon } from './supabase';
import { ConstraintEngine } from './constraints';

export async function diagnoseConstraintData() {
  console.log('🔍 Running constraint data diagnostics...');
  
  const supabasePokemon = await getAllPokemon();
  const allPokemon = supabasePokemon.map(convertSupabasePokemonToPokemon);
  console.log(`📊 Total Pokemon in database: ${allPokemon.length}`);
  
  // Test each constraint type
  const constraints = [
    // Evolution stages
    'Basic', 'First', 'Second', 'Final',
    // Special categories  
    'Baby', 'Fossil', 'Starter', 'Ultra-Beast', 'Pseudo-Legendary', 'Legendary', 'Mythical',
    // Regions
    'Kanto', 'Johto', 'Hoenn', 'Sinnoh', 'Unova', 'Kalos', 'Alola', 'Galar', 'Paldea', 'Hisui',
    // Sample types
    'Fire', 'Water', 'Electric',
    // Sample generations
    'Gen 1', 'Gen 8', 'Gen 9'
  ];
  
  const results: { [key: string]: number } = {};
  
  for (const constraintStr of constraints) {
    try {
      const constraintObj = ConstraintEngine.stringToConstraint(constraintStr);
      const matchingPokemon = allPokemon.filter(pokemon => 
        ConstraintEngine.validateConstraint(pokemon, constraintObj)
      );
      results[constraintStr] = matchingPokemon.length;
      
      if (matchingPokemon.length === 0) {
        console.log(`❌ ${constraintStr}: 0 Pokemon (parsed as ${constraintObj.type}:${constraintObj.value})`);
      } else if (matchingPokemon.length < 5) {
        console.log(`⚠️  ${constraintStr}: ${matchingPokemon.length} Pokemon (parsed as ${constraintObj.type}:${constraintObj.value})`);
      } else {
        console.log(`✅ ${constraintStr}: ${matchingPokemon.length} Pokemon`);
      }
    } catch (error) {
      console.log(`💥 ${constraintStr}: Parse error - ${error}`);
    }
  }
  
  return results;
}

export async function diagnoseEvolutionStages() {
  console.log('🔍 Checking evolution stage data...');
  
  const supabasePokemon = await getAllPokemon();
  const allPokemon = supabasePokemon.map(convertSupabasePokemonToPokemon);
  
  const stageDistribution: { [key: string]: number } = {};
  const samplesByStage: { [key: string]: string[] } = {};
  
  allPokemon.forEach(pokemon => {
    const stage = pokemon.evolution_stage?.toString() || 'undefined';
    stageDistribution[stage] = (stageDistribution[stage] || 0) + 1;
    
    if (!samplesByStage[stage]) samplesByStage[stage] = [];
    if (samplesByStage[stage].length < 3) {
      samplesByStage[stage].push(pokemon.name);
    }
  });
  
  console.log('Evolution stage distribution:', stageDistribution);
  console.log('Samples by stage:', samplesByStage);
  
  return { stageDistribution, samplesByStage };
}

export async function diagnoseSpecialCategories() {
  console.log('🔍 Checking special category fields...');
  
  const supabasePokemon = await getAllPokemon();
  const allPokemon = supabasePokemon.map(convertSupabasePokemonToPokemon);
  
  // Use the actual constraint validation logic for accurate counts
  const pseudoLegendaryConstraint = ConstraintEngine.stringToConstraint('Pseudo-Legendary');
  
  const specialCounts = {
    legendary: allPokemon.filter(p => p.is_legendary).length,
    mythical: allPokemon.filter(p => p.is_mythical).length,
    baby: allPokemon.filter(p => p.is_baby).length,
    has_base_stat_total: allPokemon.filter(p => p.base_stat_total).length,
    pseudo_legendary: allPokemon.filter(p => ConstraintEngine.validateConstraint(p, pseudoLegendaryConstraint)).length,
  };
  
  console.log('Special category counts:', specialCounts);
  
  // Sample some Pokemon to see their data structure
  console.log('Sample Pokemon data:');
  console.log(allPokemon.slice(0, 3).map(p => ({
    name: p.name,
    evolution_stage: p.evolution_stage,
    is_legendary: p.is_legendary,
    is_mythical: p.is_mythical,
    is_baby: p.is_baby,
    base_stat_total: p.base_stat_total,
    region: p.region,
    generation: p.generation
  })));
  
  return specialCounts;
}
