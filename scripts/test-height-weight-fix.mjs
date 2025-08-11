// Test script to verify height/weight conversion fix

// Our corrected conversion functions
const formatHeight = (meters) => {
  const roundedMeters = Math.round(meters * 100) / 100; // Round to 2 decimal places
  const feet = Math.floor(meters * 3.28084);
  const inches = Math.round((meters * 3.28084 - feet) * 12);
  return `${roundedMeters}m (${feet}'${inches}")`;
};

const formatWeight = (kg) => {
  const roundedKg = Math.round(kg * 100) / 100; // Round to 2 decimal places
  const lbs = Math.round(kg * 2.20462);
  return `${roundedKg}kg (${lbs} lbs)`;
};

console.log('🧪 Testing height/weight conversion fix...\n');

// Test with known values from our database
const testCases = [
  { name: 'Pikachu', height: 0.4, weight: 6 },
  { name: 'Charizard', height: 1.7, weight: 90.5 },
  { name: 'Mewtwo', height: 2, weight: 122 },
  { name: 'Mewtwo Mega X', height: 2.3, weight: 127 },
  { name: 'Mewtwo Mega Y', height: 1.5, weight: 33 }
];

testCases.forEach(pokemon => {
  console.log(`${pokemon.name}:`);
  console.log(`  Height: ${formatHeight(pokemon.height)}`);
  console.log(`  Weight: ${formatWeight(pokemon.weight)}`);
  console.log('');
});

console.log('✅ These should now match expected real-world Pokemon dimensions!');
