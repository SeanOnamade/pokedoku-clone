import { createClient } from '@supabase/supabase-js';

// MANUAL KEYS - User needs to replace these with their actual values
const supabaseUrl = 'YOUR_SUPABASE_URL'; // e.g., 'https://abc123.supabase.co'
const supabaseServiceKey = 'YOUR_SUPABASE_SERVICE_ROLE_KEY'; // From Supabase project settings

if (supabaseUrl === 'YOUR_SUPABASE_URL' || supabaseServiceKey === 'YOUR_SUPABASE_SERVICE_ROLE_KEY') {
  console.error('❌ Please edit this script and add your actual Supabase credentials');
  console.error('Find them in your Supabase project settings -> API');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

// Special category data
const BABY_POKEMON = [
  'pichu', 'cleffa', 'igglybuff', 'togepi', 'tyrogue', 'smoochum', 'elekid', 'magby',
  'azurill', 'wynaut', 'budew', 'chingling', 'bonsly', 'mime-jr', 'happiny', 'munchlax',
  'riolu', 'mantyke'
];

const STARTER_POKEMON = [
  // Gen 1
  'bulbasaur', 'ivysaur', 'venusaur', 'charmander', 'charmeleon', 'charizard', 
  'squirtle', 'wartortle', 'blastoise',
  // Gen 2  
  'chikorita', 'bayleef', 'meganium', 'cyndaquil', 'quilava', 'typhlosion',
  'totodile', 'croconaw', 'feraligatr',
  // Gen 3
  'treecko', 'grovyle', 'sceptile', 'torchic', 'combusken', 'blaziken',
  'mudkip', 'marshtomp', 'swampert',
  // Gen 4
  'turtwig', 'grotle', 'torterra', 'chimchar', 'monferno', 'infernape',
  'piplup', 'prinplup', 'empoleon',
  // Gen 5
  'snivy', 'servine', 'serperior', 'tepig', 'pignite', 'emboar',
  'oshawott', 'dewott', 'samurott',
  // Gen 6
  'chespin', 'quilladin', 'chesnaught', 'fennekin', 'braixen', 'delphox',
  'froakie', 'frogadier', 'greninja',
  // Gen 7
  'rowlet', 'dartrix', 'decidueye', 'litten', 'torracat', 'incineroar',
  'popplio', 'brionne', 'primarina',
  // Gen 8
  'grookey', 'thwackey', 'rillaboom', 'scorbunny', 'raboot', 'cinderace',
  'sobble', 'drizzile', 'inteleon',
  // Gen 9
  'sprigatito', 'floragato', 'meowscarada', 'fuecoco', 'crocalor', 'skeledirge',
  'quaxly', 'quaxwell', 'quaquaval',
  // Hisui forms
  'typhlosion-hisui', 'samurott-hisui', 'decidueye-hisui'
];

const ULTRA_BEASTS = [
  'nihilego', 'buzzwole', 'pheromosa', 'xurkitree', 'celesteela', 'kartana', 
  'guzzlord', 'poipole', 'naganadel', 'stakataka', 'blacephalon'
];

const FOSSIL_POKEMON = [
  'omanyte', 'omastar', 'kabuto', 'kabutops', 'aerodactyl', 'aerodactyl-mega',
  'lileep', 'cradily', 'anorith', 'armaldo', 'cranidos', 'rampardos',
  'shieldon', 'bastiodon', 'tirtouga', 'carracosta', 'archen', 'archeops',
  'tyrunt', 'tyrantrum', 'amaura', 'aurorus', 'dracozolt', 'arctozolt',
  'dracovish', 'arctovish'
];

async function main() {
  console.log('🚀 Starting special category updates...');
  console.log('Note: You need to first run these SQL commands in Supabase SQL Editor:');
  console.log(`
ALTER TABLE pokemon ADD COLUMN IF NOT EXISTS is_baby BOOLEAN DEFAULT FALSE;
ALTER TABLE pokemon ADD COLUMN IF NOT EXISTS is_starter BOOLEAN DEFAULT FALSE; 
ALTER TABLE pokemon ADD COLUMN IF NOT EXISTS is_ultra_beast BOOLEAN DEFAULT FALSE;
ALTER TABLE pokemon ADD COLUMN IF NOT EXISTS is_fossil BOOLEAN DEFAULT FALSE;
ALTER TABLE pokemon ADD COLUMN IF NOT EXISTS base_stat_total INTEGER;
`);
  
  console.log('Then this script will populate the data...');
  
  // Update baby Pokemon
  const { error: babyError } = await supabase
    .from('pokemon')
    .update({ is_baby: true })
    .in('name', BABY_POKEMON);
    
  if (babyError) {
    console.error('❌ Error updating baby Pokemon:', babyError);
  } else {
    console.log(`✅ Updated ${BABY_POKEMON.length} baby Pokemon`);
  }
  
  // Update starter Pokemon
  const { error: starterError } = await supabase
    .from('pokemon')
    .update({ is_starter: true })
    .in('name', STARTER_POKEMON);
    
  if (starterError) {
    console.error('❌ Error updating starter Pokemon:', starterError);
  } else {
    console.log(`✅ Updated ${STARTER_POKEMON.length} starter Pokemon`);
  }
  
  // Update Ultra-Beast Pokemon
  const { error: ubError } = await supabase
    .from('pokemon')
    .update({ is_ultra_beast: true })
    .in('name', ULTRA_BEASTS);
    
  if (ubError) {
    console.error('❌ Error updating Ultra-Beast Pokemon:', ubError);
  } else {
    console.log(`✅ Updated ${ULTRA_BEASTS.length} Ultra-Beast Pokemon`);
  }
  
  // Update fossil Pokemon
  const { error: fossilError } = await supabase
    .from('pokemon')
    .update({ is_fossil: true })
    .in('name', FOSSIL_POKEMON);
    
  if (fossilError) {
    console.error('❌ Error updating fossil Pokemon:', fossilError);
  } else {
    console.log(`✅ Updated ${FOSSIL_POKEMON.length} fossil Pokemon`);
  }
  
  // Update base stat totals
  console.log('📊 Calculating and updating base stat totals...');
  
  const { data: allPokemon, error: fetchError } = await supabase
    .from('pokemon')
    .select('id, name, base_stats')
    .not('base_stats', 'is', null);
    
  if (fetchError) {
    console.error('❌ Error fetching Pokemon:', fetchError);
    return;
  }
  
  let updated = 0;
  for (const pokemon of allPokemon) {
    if (pokemon.base_stats) {
      const stats = pokemon.base_stats;
      const total = (stats.hp || 0) + (stats.attack || 0) + (stats.defense || 0) + 
                   (stats.special_attack || 0) + (stats.special_defense || 0) + (stats.speed || 0);
      
      const { error: updateError } = await supabase
        .from('pokemon')
        .update({ base_stat_total: total })
        .eq('id', pokemon.id);
        
      if (updateError) {
        console.error(`❌ Error updating ${pokemon.name}:`, updateError);
      } else {
        updated++;
        if (updated % 100 === 0) {
          console.log(`📊 Updated ${updated} Pokemon...`);
        }
      }
    }
  }
  
  console.log(`✅ Updated base stat totals for ${updated} Pokemon`);
  
  // Verify
  const counts = await Promise.all([
    supabase.from('pokemon').select('id', { count: 'exact' }).eq('is_baby', true),
    supabase.from('pokemon').select('id', { count: 'exact' }).eq('is_starter', true),
    supabase.from('pokemon').select('id', { count: 'exact' }).eq('is_ultra_beast', true),
    supabase.from('pokemon').select('id', { count: 'exact' }).eq('is_fossil', true),
    supabase.from('pokemon').select('id', { count: 'exact' }).eq('base_stat_total', 600)
  ]);
  
  console.log('📊 Final counts:');
  console.log(`  Baby Pokemon: ${counts[0].count}`);
  console.log(`  Starter Pokemon: ${counts[1].count}`);
  console.log(`  Ultra-Beast Pokemon: ${counts[2].count}`);
  console.log(`  Fossil Pokemon: ${counts[3].count}`);
  console.log(`  Pseudo-Legendary (600 BST): ${counts[4].count}`);
  
  console.log('🎉 All special category updates completed!');
}

main().catch(console.error);
