#!/usr/bin/env node

/**
 * Create achievement system using direct Supabase operations
 */

import { createClient } from '@supabase/supabase-js';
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

// Achievement definitions
const achievements = [
  {
    id: 'legendary_birds',
    name: 'Legendary Birds',
    description: 'Use Articuno, Zapdos, and Moltres in completed puzzles',
    category: 'collection',
    emoji: '🐦',
    rarity: 'rare',
    requirements: { pokemon_ids: [144, 145, 146] },
    total_required: 3,
    sort_order: 10
  },
  {
    id: 'legendary_beasts',
    name: 'Legendary Beasts',
    description: 'Use Raikou, Entei, and Suicune in completed puzzles',
    category: 'collection',
    emoji: '⚡',
    rarity: 'rare',
    requirements: { pokemon_ids: [243, 244, 245] },
    total_required: 3,
    sort_order: 11
  },
  {
    id: 'weather_masters',
    name: 'Weather Masters',
    description: 'Use Kyogre, Groudon, and Rayquaza in completed puzzles',
    category: 'collection',
    emoji: '🌪️',
    rarity: 'epic',
    requirements: { pokemon_ids: [382, 383, 384] },
    total_required: 3,
    sort_order: 12
  },
  {
    id: 'creation_trio',
    name: 'Creation Trio',
    description: 'Use Dialga, Palkia, and Giratina in completed puzzles',
    category: 'collection',
    emoji: '⭐',
    rarity: 'epic',
    requirements: { pokemon_ids: [483, 484, 487] },
    total_required: 3,
    sort_order: 13
  },
  {
    id: 'starter_squad',
    name: 'Starter Squad',
    description: 'Use all 3 starter Pokemon from any single generation',
    category: 'collection',
    emoji: '🌱',
    rarity: 'common',
    requirements: { type: 'generation_starters', generations: [1,2,3,4,5,6,7,8,9] },
    total_required: 3,
    sort_order: 14
  },
  {
    id: 'type_master',
    name: 'Type Master',
    description: 'Use Pokemon of all 18 different types in completed puzzles',
    category: 'type',
    emoji: '🎯',
    rarity: 'legendary',
    requirements: { types: ['normal','fire','water','grass','electric','psychic','ice','dragon','dark','fighting','poison','ground','flying','rock','bug','ghost','steel','fairy'] },
    total_required: 18,
    sort_order: 20
  },
  {
    id: 'fire_expert',
    name: 'Fire Type Expert',
    description: 'Use 10 different Fire-type Pokemon in completed puzzles',
    category: 'type',
    emoji: '🔥',
    rarity: 'common',
    requirements: { type: 'fire', unique_pokemon: true },
    total_required: 10,
    sort_order: 21
  },
  {
    id: 'water_expert',
    name: 'Water Type Expert',
    description: 'Use 10 different Water-type Pokemon in completed puzzles',
    category: 'type',
    emoji: '💧',
    rarity: 'common',
    requirements: { type: 'water', unique_pokemon: true },
    total_required: 10,
    sort_order: 22
  },
  {
    id: 'grass_expert',
    name: 'Grass Type Expert',
    description: 'Use 10 different Grass-type Pokemon in completed puzzles',
    category: 'type',
    emoji: '🌿',
    rarity: 'common',
    requirements: { type: 'grass', unique_pokemon: true },
    total_required: 10,
    sort_order: 23
  },
  {
    id: 'gotta_catch_all_gens',
    name: 'Gotta Catch All Gens',
    description: 'Use Pokemon from every generation in completed puzzles',
    category: 'generation',
    emoji: '🌍',
    rarity: 'rare',
    requirements: { generations: [1,2,3,4,5,6,7,8,9] },
    total_required: 9,
    sort_order: 30
  },
  {
    id: 'gen1_purist',
    name: 'Gen 1 Purist',
    description: 'Complete 10 puzzles using only Generation 1 Pokemon',
    category: 'generation',
    emoji: '🎮',
    rarity: 'common',
    requirements: { generation: 1, puzzle_count: true },
    total_required: 10,
    sort_order: 31
  },
  {
    id: 'cross_gen_master',
    name: 'Cross-Gen Master',
    description: 'Use Pokemon from 4+ different generations in a single day',
    category: 'generation',
    emoji: '🔄',
    rarity: 'rare',
    requirements: { type: 'daily_diversity', min_generations: 4 },
    total_required: 4,
    sort_order: 32
  },
  {
    id: 'fossil_hunter',
    name: 'Fossil Hunter',
    description: 'Use 5 different fossil Pokemon in completed puzzles',
    category: 'special',
    emoji: '🦴',
    rarity: 'common',
    requirements: { category: 'fossil', unique_pokemon: true },
    total_required: 5,
    sort_order: 40
  },
  {
    id: 'baby_steps',
    name: 'Baby Steps',
    description: 'Use 5 different baby Pokemon in completed puzzles',
    category: 'special',
    emoji: '👶',
    rarity: 'common',
    requirements: { category: 'baby', unique_pokemon: true },
    total_required: 5,
    sort_order: 41
  },
  {
    id: 'legendary_collector',
    name: 'Legendary Collector',
    description: 'Use 10 different legendary Pokemon in completed puzzles',
    category: 'special',
    emoji: '👑',
    rarity: 'epic',
    requirements: { category: 'legendary', unique_pokemon: true },
    total_required: 10,
    sort_order: 42
  },
  // NEW EASY ACHIEVEMENTS FOR BETTER PROGRESSION
  {
    id: 'first_puzzle',
    name: 'First Steps',
    description: 'Complete your very first puzzle!',
    category: 'milestone',
    emoji: '🎉',
    rarity: 'common',
    requirements: { type: 'puzzle_count' },
    total_required: 1,
    sort_order: 1
  },
  {
    id: 'puzzle_streak_3',
    name: 'Getting Started',
    description: 'Complete 3 puzzles in total',
    category: 'milestone',
    emoji: '🚀',
    rarity: 'common',
    requirements: { type: 'puzzle_count' },
    total_required: 3,
    sort_order: 2
  },
  {
    id: 'electric_starter',
    name: 'Electric Starter',
    description: 'Use 3 different Electric-type Pokemon',
    category: 'type',
    emoji: '⚡',
    rarity: 'common',
    requirements: { type: 'electric', unique_pokemon: true },
    total_required: 3,
    sort_order: 24
  },
  {
    id: 'normal_trainer',
    name: 'Normal Trainer',
    description: 'Use 5 different Normal-type Pokemon',
    category: 'type',
    emoji: '🐾',
    rarity: 'common',
    requirements: { type: 'normal', unique_pokemon: true },
    total_required: 5,
    sort_order: 25
  },
  {
    id: 'flying_ace',
    name: 'Flying Ace',
    description: 'Use 5 different Flying-type Pokemon',
    category: 'type',
    emoji: '🦅',
    rarity: 'common',
    requirements: { type: 'flying', unique_pokemon: true },
    total_required: 5,
    sort_order: 26
  },
  {
    id: 'kanto_explorer',
    name: 'Kanto Explorer',
    description: 'Use 10 different Kanto region Pokemon',
    category: 'generation',
    emoji: '🗾',
    rarity: 'common',
    requirements: { region: 'kanto', unique_pokemon: true },
    total_required: 10,
    sort_order: 33
  },
  {
    id: 'evolution_master',
    name: 'Evolution Master',
    description: 'Use 5 different Final evolution stage Pokemon',
    category: 'special',
    emoji: '🔗',
    rarity: 'common',
    requirements: { evolution_stage: 'final', unique_pokemon: true },
    total_required: 5,
    sort_order: 43
  },
  {
    id: 'daily_player',
    name: 'Daily Player',
    description: 'Complete the daily puzzle 3 times',
    category: 'milestone',
    emoji: '📅',
    rarity: 'common',
    requirements: { type: 'daily_puzzle_count' },
    total_required: 3,
    sort_order: 3
  },
  {
    id: 'type_variety',
    name: 'Type Variety',
    description: 'Use Pokemon of 5 different types',
    category: 'type',
    emoji: '🌈',
    rarity: 'common',
    requirements: { type: 'type_variety' },
    total_required: 5,
    sort_order: 27
  },
  {
    id: 'quick_solver',
    name: 'Quick Solver',
    description: 'Complete a puzzle in under 2 minutes',
    category: 'performance',
    emoji: '⏱️',
    rarity: 'common',
    requirements: { type: 'completion_time', max_seconds: 120 },
    total_required: 1,
    sort_order: 50
  }
];

async function createAchievements() {
  try {
    console.log('🚀 Creating achievement system...');

    // Check if achievements table exists
    console.log('📋 Checking for achievements table...');
    const { data: tableExists, error: tableCheckError } = await supabase
      .from('achievements')
      .select('id')
      .limit(1);

    if (tableCheckError) {
      console.log('❌ Achievements table does not exist. Please create it manually in Supabase dashboard:');
      console.log(`
CREATE TABLE achievements (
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

CREATE TABLE user_achievement_progress (
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  achievement_id VARCHAR(50) REFERENCES achievements(id) ON DELETE CASCADE,
  current_progress INTEGER DEFAULT 0,
  total_required INTEGER NOT NULL,
  progress_data JSONB DEFAULT '{}',
  completed_at TIMESTAMPTZ NULL,
  first_progress_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, achievement_id)
);

ALTER TABLE user_puzzle_completions 
ADD COLUMN IF NOT EXISTS pokemon_used INTEGER[] DEFAULT '{}';
      `);
      return;
    }

    console.log('✅ Achievements table exists');

    // Insert achievements
    console.log('📊 Inserting achievement definitions...');
    for (const achievement of achievements) {
      const { error } = await supabase
        .from('achievements')
        .upsert(achievement);
      
      if (error) {
        console.error(`❌ Error inserting ${achievement.id}:`, error);
      } else {
        console.log(`✅ ${achievement.emoji} ${achievement.name}`);
      }
    }

    console.log('🎯 Achievement system created successfully!');
    
    // Test by fetching achievements
    const { data: allAchievements, error: fetchError } = await supabase
      .from('achievements')
      .select('id, name, emoji, category, rarity')
      .order('sort_order');

    if (fetchError) {
      console.error('Error fetching achievements:', fetchError);
    } else {
      console.log(`\n🏆 ${allAchievements?.length} achievements available:`);
      const byCategory = allAchievements?.reduce((acc, ach) => {
        if (!acc[ach.category]) acc[ach.category] = [];
        acc[ach.category].push(ach);
        return acc;
      }, {});

      Object.entries(byCategory || {}).forEach(([category, achs]) => {
        console.log(`\n${category.toUpperCase()}:`);
        achs.forEach(ach => {
          console.log(`  ${ach.emoji} ${ach.name} (${ach.rarity})`);
        });
      });
    }

  } catch (error) {
    console.error('❌ Failed to create achievements:', error);
    process.exit(1);
  }
}

createAchievements();
