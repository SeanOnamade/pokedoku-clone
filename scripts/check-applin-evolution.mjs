import fetch from 'node-fetch';

async function checkApplinEvolution() {
  try {
    console.log('🍎 Checking Applin evolution chain from PokeAPI...\n');
    
    const response = await fetch('https://pokeapi.co/api/v2/evolution-chain/442/');
    const data = await response.json();
    
    console.log('Raw PokeAPI chain structure:');
    console.log(JSON.stringify(data.chain, null, 2));
    
    console.log('\n📊 Evolution Analysis:');
    
    function analyzeChain(node, level = 0) {
      const indent = '  '.repeat(level);
      console.log(`${indent}${node.species.name}`);
      
      if (node.evolves_to.length > 0) {
        console.log(`${indent}├─ Evolves to:`);
        node.evolves_to.forEach((evolution, index) => {
          const isLast = index === node.evolves_to.length - 1;
          console.log(`${indent}${isLast ? '└─' : '├─'} ${evolution.species.name}`);
          
          if (evolution.evolves_to.length > 0) {
            evolution.evolves_to.forEach((subEvolution) => {
              console.log(`${indent}   └─ ${subEvolution.species.name}`);
            });
          }
        });
      }
    }
    
    analyzeChain(data.chain);
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

checkApplinEvolution();
