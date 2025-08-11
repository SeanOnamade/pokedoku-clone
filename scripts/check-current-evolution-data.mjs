import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();
dotenv.config({ path: '.env.local' });

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

async function checkCurrentEvolutionData() {
  console.log('🗄️ Checking evolution data in our database...\n');
  
  // First check what columns exist
  const { data: sampleRow } = await supabase
    .from('pokemon')
    .select('*')
    .limit(1);
    
  if (sampleRow && sampleRow.length > 0) {
    const allColumns = Object.keys(sampleRow[0]);
    const evolutionColumns = allColumns.filter(col => 
      col.includes('evol') || col.includes('chain') || col.includes('stage') || col.includes('from')
    );
    
    console.log('📋 All columns:', allColumns.join(', '));
    console.log('🧬 Evolution-related columns:', evolutionColumns.join(', ') || 'none found');
    console.log('');
  }

  // Now check some sample Pokemon data with available columns
  const { data: samplePokemon, error } = await supabase
    .from('pokemon')
    .select('name, pokedex_number, evolution_stage, evolves_from')
    .in('name', ['pichu', 'pikachu', 'raichu', 'charmander', 'charmeleon', 'charizard', 'eevee', 'vaporeon'])
    .order('pokedex_number');
    
  if (error) {
    console.error('❌ Error:', error);
    return;
  }
  
  console.log('📊 Current evolution data in database:');
  console.log('     Name      | Stage    | Evolves from');
  console.log('     ----------|----------|-------------');
  samplePokemon.forEach(p => {
    console.log('     ' + p.name.padEnd(9) + 
               ' | ' + (p.evolution_stage || 'null').padEnd(8) + 
               ' | ' + (p.evolves_from || 'null'));
  });
  
  // Also check what columns we have in the pokemon table
  console.log('\n🔍 Checking pokemon table schema...');
  const { data: columns, error: schemaError } = await supabase
    .rpc('get_table_columns', { table_name: 'pokemon' })
    .limit(1);
    
  if (schemaError) {
    console.log('⚠️ Could not check schema via RPC, using sample row instead...');
    const { data: sampleRow } = await supabase
      .from('pokemon')
      .select('*')
      .limit(1);
    
    if (sampleRow && sampleRow.length > 0) {
      console.log('📋 Available columns:', Object.keys(sampleRow[0]).join(', '));
    }
  }
}

checkCurrentEvolutionData().catch(console.error);
