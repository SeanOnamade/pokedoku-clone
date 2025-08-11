import fetch from 'node-fetch';

async function checkEvolutionData() {
  console.log('🔍 Checking PokeAPI evolution chain data...\n');

  try {
    // Let's check a few different Pokemon with different evolution patterns
    const testCases = [
      { name: 'pikachu', expectedChain: 'pichu -> pikachu -> raichu' },
      { name: 'eevee', expectedChain: 'eevee -> multiple evolutions' },
      { name: 'charmander', expectedChain: 'charmander -> charmeleon -> charizard' },
      { name: 'ditto', expectedChain: 'no evolution' }
    ];

    for (const testCase of testCases) {
      console.log(`📋 Testing: ${testCase.name} (${testCase.expectedChain})`);
      
      // First get the Pokemon species data
      const speciesResponse = await fetch(`https://pokeapi.co/api/v2/pokemon-species/${testCase.name}`);
      if (!speciesResponse.ok) {
        console.log(`❌ Failed to fetch species data for ${testCase.name}`);
        continue;
      }
      
      const speciesData = await speciesResponse.json();
      console.log(`   Evolution chain URL: ${speciesData.evolution_chain.url}`);
      
      // Now get the evolution chain data
      const evolutionResponse = await fetch(speciesData.evolution_chain.url);
      if (!evolutionResponse.ok) {
        console.log(`❌ Failed to fetch evolution chain for ${testCase.name}`);
        continue;
      }
      
      const evolutionData = await evolutionResponse.json();
      console.log(`   Evolution chain ID: ${evolutionData.id}`);
      
      // Parse the evolution chain structure
      const parseEvolutionChain = (chain) => {
        const evolutions = [];
        
        const traverse = (node, level = 0) => {
          evolutions.push({
            name: node.species.name,
            level: level,
            trigger: node.evolution_details[0]?.trigger?.name || 'base',
            min_level: node.evolution_details[0]?.min_level || null,
            item: node.evolution_details[0]?.item?.name || null,
            conditions: node.evolution_details[0] || null
          });
          
          // Recursively process all evolution paths
          if (node.evolves_to && node.evolves_to.length > 0) {
            node.evolves_to.forEach(evolution => traverse(evolution, level + 1));
          }
        };
        
        traverse(chain);
        return evolutions;
      };
      
      const evolutions = parseEvolutionChain(evolutionData.chain);
      console.log('   Evolution tree:');
      evolutions.forEach(evo => {
        const indent = '    ' + '  '.repeat(evo.level);
        const details = evo.trigger === 'base' ? '(base form)' : 
                       evo.min_level ? `(level ${evo.min_level})` :
                       evo.item ? `(${evo.item})` : 
                       `(${evo.trigger})`;
        console.log(`${indent}${evo.name} ${details}`);
      });
      
      console.log('');
    }

  } catch (error) {
    console.error('❌ Error checking evolution data:', error);
  }
}

checkEvolutionData();
