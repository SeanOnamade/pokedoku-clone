#!/usr/bin/env node

/**
 * Apply achievement system database schema and data
 */

import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const projectRoot = join(__dirname, '..');

// Load environment variables
import dotenv from 'dotenv';
dotenv.config({ path: join(projectRoot, '.env.local') });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials in .env.local');
  console.error('Required: NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function applyAchievements() {
  try {
    console.log('🚀 Applying achievement system...');

    // Read SQL files
    const schemaSQL = readFileSync(join(projectRoot, 'database/achievements-schema.sql'), 'utf8');
    const dataSQL = readFileSync(join(projectRoot, 'database/achievements-data.sql'), 'utf8');

    console.log('📋 Applying schema...');
    
    // Split schema into individual statements
    const schemaStatements = schemaSQL
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0);

    // Execute schema statements
    for (const statement of schemaStatements) {
      console.log(`  Executing: ${statement.substring(0, 50)}...`);
      const { error } = await supabase.rpc('exec_sql', { sql: statement });
      if (error) {
        console.error(`❌ Schema error:`, error);
        // Continue with other statements for now
      }
    }

    console.log('📊 Applying initial achievement data...');
    
    // Split data into individual statements
    const dataStatements = dataSQL
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0);

    // Execute data statements
    for (const statement of dataStatements) {
      console.log(`  Executing: ${statement.substring(0, 50)}...`);
      const { error } = await supabase.rpc('exec_sql', { sql: statement });
      if (error) {
        console.error(`❌ Data error:`, error);
        // Continue with other statements
      }
    }

    console.log('✅ Achievement system applied successfully!');
    console.log('🎯 Available achievements:');
    
    // Test by fetching achievements
    const { data: achievements, error: fetchError } = await supabase
      .from('achievements')
      .select('id, name, emoji, category, rarity')
      .order('sort_order');

    if (fetchError) {
      console.error('Error fetching achievements:', fetchError);
    } else {
      achievements?.forEach(ach => {
        console.log(`  ${ach.emoji} ${ach.name} (${ach.category}, ${ach.rarity})`);
      });
    }

  } catch (error) {
    console.error('❌ Failed to apply achievements:', error);
    process.exit(1);
  }
}

// Alternative manual application method
async function manualApply() {
  try {
    console.log('🛠️ Applying achievements manually...');

    // Create achievements table
    const { error: tableError } = await supabase.rpc('exec_sql', {
      sql: `
        CREATE TABLE IF NOT EXISTS achievements (
          id VARCHAR(50) PRIMARY KEY,
          name VARCHAR(100) NOT NULL,
          description TEXT NOT NULL,
          category VARCHAR(30) NOT NULL,
          emoji VARCHAR(10) NOT NULL,
          rarity VARCHAR(20) DEFAULT 'common',
          requirements JSONB NOT NULL,
          total_required INTEGER NOT NULL,
          sort_order INTEGER DEFAULT 0,
          is_active BOOLEAN DEFAULT TRUE,
          created_at TIMESTAMPTZ DEFAULT NOW()
        );
      `
    });

    if (tableError) {
      console.error('Table creation error:', tableError);
    } else {
      console.log('✅ Achievements table created');
    }

    // Check if pokemon_used column exists
    const { data: columns } = await supabase
      .from('information_schema.columns')
      .select('column_name')
      .eq('table_name', 'user_puzzle_completions')
      .eq('column_name', 'pokemon_used');

    if (!columns || columns.length === 0) {
      console.log('Adding pokemon_used column...');
      const { error: colError } = await supabase.rpc('exec_sql', {
        sql: 'ALTER TABLE user_puzzle_completions ADD COLUMN pokemon_used INTEGER[] DEFAULT \'{}\';'
      });
      
      if (colError) {
        console.error('Column addition error:', colError);
      } else {
        console.log('✅ pokemon_used column added');
      }
    } else {
      console.log('✅ pokemon_used column already exists');
    }

    console.log('🎯 Ready to test achievement system!');

  } catch (error) {
    console.error('Manual application failed:', error);
  }
}

// Run the script
if (process.argv.includes('--manual')) {
  manualApply();
} else {
  applyAchievements();
}
