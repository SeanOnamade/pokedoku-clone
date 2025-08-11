import fetch from 'node-fetch';

// Simulate the parsePokeAPIEvolutionChain function locally
function parsePokeAPIEvolutionChain(chain, allPokemon) {
  const stages = [];
  const relationships = new Map();
  
  // Helper function to traverse the evolution tree and assign stages correctly
  const traverse = (node, currentStage = 0) => {
    const pokemonName = node.species.name;
    const pokemon = allPokemon.find(p => p.name === pokemonName);
    
    if (pokemon) {
      // Ensure we have enough stages
      while (stages.length <= currentStage) {
        stages.push([]);
      }
      
      // Add this Pokemon to the current stage (avoid duplicates)
      if (!stages[currentStage].find(p => p.name === pokemonName)) {
        stages[currentStage].push(pokemon);
      }
    }
    
    // Process all evolutions and track relationships
    if (node.evolves_to.length > 0) {
      const children = node.evolves_to.map(evo => evo.species.name);
      relationships.set(pokemonName, children);
      
      for (const evolution of node.evolves_to) {
        traverse(evolution, currentStage + 1);
      }
    }
  };
  
  // Start traversal from the root (base Pokemon)
  traverse(chain, 0);
  
  // Clean up: remove empty stages and sort each stage by Pokedex number
  const cleanStages = stages.filter(stage => stage.length > 0)
                            .map(stage => stage.sort((a, b) => a.id - b.id));
  
  return { stages: cleanStages, relationships };
}

async function testApplinFix() {
  try {
    console.log('🍎 Testing Applin evolution relationships fix...\n');
    
    // Fetch the PokeAPI chain
    const response = await fetch('https://pokeapi.co/api/v2/evolution-chain/442/');
    const data = await response.json();
    
    // Mock Pokemon data
    const mockPokemon = [
      { name: 'applin', id: 840 },
      { name: 'flapple', id: 841 },
      { name: 'appletun', id: 842 },
      { name: 'dipplin', id: 1011 },
      { name: 'hydrapple', id: 1019 }
    ];
    
    const { stages, relationships } = parsePokeAPIEvolutionChain(data.chain, mockPokemon);
    
    console.log('📊 Parsed Evolution Structure:');
    console.log('Stages:', stages.map(stage => stage.map(p => p.name)));
    console.log('Relationships:', Object.fromEntries(relationships));
    
    console.log('\n🔍 Evolution Analysis:');
    console.log('- Applin evolves to:', relationships.get('applin') || []);
    console.log('- Flapple evolves to:', relationships.get('flapple') || ['(none - final form)']);
    console.log('- Appletun evolves to:', relationships.get('appletun') || ['(none - final form)']);
    console.log('- Dipplin evolves to:', relationships.get('dipplin') || []);
    
    console.log('\n✅ Expected Behavior:');
    console.log('- Appletun should NOT point to Hydrapple');
    console.log('- Only Dipplin should point to Hydrapple');
    
    const appletunEvolvesTo = relationships.get('appletun') || [];
    const dipplinEvolvesTo = relationships.get('dipplin') || [];
    
    if (appletunEvolvesTo.length === 0) {
      console.log('✅ FIXED: Appletun correctly has no evolutions!');
    } else {
      console.log('❌ ISSUE: Appletun still shows evolutions:', appletunEvolvesTo);
    }
    
    if (dipplinEvolvesTo.includes('hydrapple')) {
      console.log('✅ CORRECT: Dipplin correctly evolves to Hydrapple!');
    } else {
      console.log('❌ ISSUE: Dipplin does not evolve to Hydrapple:', dipplinEvolvesTo);
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

testApplinFix();
