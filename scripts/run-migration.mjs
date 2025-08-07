import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

// Load environment variables from .env.local
dotenv.config({ path: '.env.local' });

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

console.log('🚀 Starting Pokemon data migration...');
console.log('📊 Environment check:');
console.log('- SUPABASE_URL:', SUPABASE_URL ? '✅ Set' : '❌ Missing');
console.log('- SUPABASE_KEY:', SUPABASE_KEY ? '✅ Set' : '❌ Missing');

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error('❌ Missing Supabase environment variables!');
  console.error('Please check your .env.local file');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// Test the connection
console.log('🔗 Testing Supabase connection...');
const { data, error } = await supabase.from('pokemon').select('count', { count: 'exact', head: true });

if (error) {
  console.error('❌ Failed to connect to Supabase:', error.message);
  process.exit(1);
}

console.log('✅ Successfully connected to Supabase!');
console.log(`📊 Current Pokemon count: ${data?.length || 0}`);
console.log('🎉 Migration script is ready to run!');
