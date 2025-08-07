import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

console.log('🔍 Checking database schema...');

try {
  const { data, error } = await supabase
    .from('pokemon')
    .select('*')
    .limit(1);
    
  if (error) {
    console.error('❌ Pokemon table not found or accessible:', error.message);
    console.log('📝 Please run the SQL schema first in Supabase SQL Editor:');
    console.log('   1. Go to SQL Editor in Supabase dashboard');
    console.log('   2. Copy contents of database/pokemon-schema.sql');
    console.log('   3. Paste and run the SQL');
  } else {
    console.log('✅ Pokemon table exists and is accessible!');
    console.log('🚀 Ready to run migration!');
  }
} catch (err) {
  console.error('💥 Error:', err.message);
}
