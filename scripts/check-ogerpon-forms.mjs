import fetch from 'node-fetch';

async function checkOgerponForms() {
  console.log('🔍 CHECKING OGERPON FORM NAMES IN POKEAPI');
  console.log('========================================\n');
  
  // Try different potential naming conventions for Ogerpon forms
  const potentialNames = [
    'ogerpon-wellspring',
    'ogerpon-wellspring-mask', 
    'ogerpon-hearthflame',
    'ogerpon-hearthflame-mask',
    'ogerpon-cornerstone',
    'ogerpon-cornerstone-mask',
    'ogerpon-teal',
    'ogerpon-teal-mask',
    'ogerpon-water',
    'ogerpon-fire',
    'ogerpon-rock'
  ];
  
  for (const name of potentialNames) {
    try {
      console.log(`🔍 Trying ${name}...`);
      const response = await fetch(`https://pokeapi.co/api/v2/pokemon/${name}/`);
      
      if (response.ok) {
        const data = await response.json();
        const types = data.types.map(t => t.type.name);
        console.log(`   ✅ FOUND: ${name} - ID: #${data.id}, Types: ${types.join('/')}`);
      } else {
        console.log(`   ❌ Not found: ${name}`);
      }
    } catch (error) {
      console.log(`   ❌ Error checking ${name}`);
    }
  }
  
  // Also check if there's a general Pokemon species endpoint for ogerpon
  try {
    console.log('\n🔍 Checking Ogerpon species data...');
    const response = await fetch('https://pokeapi.co/api/v2/pokemon-species/ogerpon/');
    if (response.ok) {
      const data = await response.json();
      console.log('✅ Ogerpon species found');
      
      // Check if there are varieties listed
      if (data.varieties) {
        console.log('\n🎭 Ogerpon varieties:');
        data.varieties.forEach((variety, index) => {
          console.log(`   ${index + 1}. ${variety.pokemon.name} (default: ${variety.is_default})`);
        });
      }
    }
  } catch (error) {
    console.log('❌ Error checking Ogerpon species');
  }
}

checkOgerponForms().catch(console.error);
