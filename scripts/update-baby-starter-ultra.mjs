import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

// Load environment variables from .env.local (fallback to process env)
dotenv.config({ path: '.env.local' });

const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase configuration. Need SUPABASE_URL (or NEXT_PUBLIC_SUPABASE_URL) and SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

// Data lists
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

async function ensureBooleansDefaultFalse() {
  // Set NULLs to FALSE so future logic is consistent
  await supabase.from('pokemon').update({ is_baby: false }).is('is_baby', null);
  await supabase.from('pokemon').update({ is_starter: false }).is('is_starter', null);
  await supabase.from('pokemon').update({ is_ultra_beast: false }).is('is_ultra_beast', null);
}

async function updateCategory(flag, names) {
  const { error } = await supabase
    .from('pokemon')
    .update({ [flag]: true })
    .in('name', names);
  if (error) throw error;
}

async function countTrue(flag) {
  const { count } = await supabase
    .from('pokemon')
    .select('id', { count: 'exact', head: true })
    .eq(flag, true);
  return count || 0;
}

async function main() {
  console.log('🚀 Updating special categories: baby, starter, ultra-beast (no fossils, no BST)');
  console.log('ℹ️  Ensure these columns exist first in Supabase: is_baby, is_starter, is_ultra_beast');

  // Normalize NULLs
  await ensureBooleansDefaultFalse();

  // Update flags
  console.log('🍼 Setting is_baby...');
  await updateCategory('is_baby', BABY_POKEMON);

  console.log('🌱 Setting is_starter...');
  await updateCategory('is_starter', STARTER_POKEMON);

  console.log('👽 Setting is_ultra_beast...');
  await updateCategory('is_ultra_beast', ULTRA_BEASTS);

  // Verify
  const [babies, starters, ultras] = await Promise.all([
    countTrue('is_baby'),
    countTrue('is_starter'),
    countTrue('is_ultra_beast')
  ]);

  console.log('📊 Final counts:');
  console.log(`  Baby Pokemon: ${babies}`);
  console.log(`  Starter Pokemon: ${starters}`);
  console.log(`  Ultra-Beast Pokemon: ${ultras}`);

  console.log('🎉 Done');
}

main().catch((e) => {
  console.error('❌ Failed:', e.message || e);
  process.exit(1);
});


