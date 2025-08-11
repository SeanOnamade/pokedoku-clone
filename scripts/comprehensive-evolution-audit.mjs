import { createClient } from '@supabase/supabase-js';
import fetch from 'node-fetch';
import dotenv from 'dotenv';
import readline from 'readline';

// Load environment variables
dotenv.config();
dotenv.config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials in environment variables');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

// Create readline interface
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

const askQuestion = (question) => {
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      resolve(answer.trim().toLowerCase());
    });
  });
};

// Store approved fixes
const approvedFixes = [];

async function reviewEvolutionChain(chainId, pokemon) {
  console.log(`\n🔗 CHAIN ${chainId} (${pokemon.length} Pokemon)`);
  console.log('=' + '='.repeat(50));
  
  // Show current Pokemon in this chain
  console.log('📊 Current Pokemon:');
  pokemon.forEach(p => {
    console.log(`   ${p.name} (#${p.pokedex_number}) - Stage: ${p.evolution_stage}, Region: ${p.region || 'kanto'}`);
  });
  
  // Get PokeAPI data for comparison
  try {
    const response = await fetch(`https://pokeapi.co/api/v2/evolution-chain/${chainId}/`);
    if (response.ok) {
      const apiData = await response.json();
      
      const extractChain = (node) => {
        const chain = [node.species.name];
        if (node.evolves_to.length > 0) {
          node.evolves_to.forEach(evo => {
            chain.push(...extractChain(evo));
          });
        }
        return chain;
      };
      
      const apiChain = [...new Set(extractChain(apiData.chain))];
      console.log(`🌐 PokeAPI says: ${apiChain.join(' → ')}`);
    } else {
      console.log(`🌐 PokeAPI error: ${response.status}`);
    }
  } catch (err) {
    console.log(`🌐 PokeAPI error: ${err.message}`);
  }
  
  // Detect issues
  const issues = [];
  const regions = [...new Set(pokemon.map(p => p.region || 'kanto'))];
  if (regions.length > 1) {
    issues.push(`Mixed regions: ${regions.join(', ')}`);
  }
  
  const hasAlternateForms = pokemon.some(p => p.name.includes('-'));
  if (hasAlternateForms) {
    issues.push('Contains alternate forms');
  }
  
  if (pokemon.length > 4) {
    issues.push(`Large chain (${pokemon.length} Pokemon)`);
  }
  
  if (issues.length > 0) {
    console.log(`⚠️  Issues detected: ${issues.join(', ')}`);
  }
  
  // Ask user for decision
  const decision = await askQuestion(`\n❓ What should we do with this chain? (f=fix, s=skip, q=quit): `);
  
  if (decision === 'q' || decision === 'quit') {
    return 'quit';
  }
  
  if (decision === 'f' || decision === 'fix') {
    // Ask user how they want to fix it
    console.log('\n🔧 How should this be fixed?');
    console.log('   1. Split by region (e.g., Kantonian vs Alolan)');
    console.log('   2. Keep together but filter in UI');
    console.log('   3. Custom fix (describe)');
    console.log('   4. Skip this one');
    
    const fixType = await askQuestion('Choose fix type (1-4): ');
    
    if (fixType === '1') {
      // Group by region for splitting
      const regionGroups = {};
      pokemon.forEach(p => {
        const region = p.region || 'kanto';
        if (!regionGroups[region]) regionGroups[region] = [];
        regionGroups[region].push(p.name);
      });
      
      console.log('\n📋 Proposed regional splits:');
      Object.entries(regionGroups).forEach(([region, names]) => {
        console.log(`   ${region}: ${names.join(' → ')}`);
      });
      
      const confirm = await askQuestion('Approve this split? (y/n): ');
      if (confirm === 'y' || confirm === 'yes') {
        approvedFixes.push({
          chainId,
          type: 'split_by_region',
          regionGroups,
          pokemon: pokemon.map(p => ({ name: p.name, region: p.region || 'kanto' }))
        });
        console.log('✅ Added to approved fixes');
      }
    } else if (fixType === '2') {
      approvedFixes.push({
        chainId,
        type: 'ui_filter',
        pokemon: pokemon.map(p => ({ name: p.name, region: p.region || 'kanto' }))
      });
      console.log('✅ Added to approved fixes (UI filtering)');
    } else if (fixType === '3') {
      const customDescription = await askQuestion('Describe the custom fix: ');
      approvedFixes.push({
        chainId,
        type: 'custom',
        description: customDescription,
        pokemon: pokemon.map(p => ({ name: p.name, region: p.region || 'kanto' }))
      });
      console.log('✅ Added to approved fixes (custom)');
    }
  }
  
  return 'continue';
}

async function comprehensiveEvolutionAudit() {
  console.log('🔍 COMPREHENSIVE EVOLUTION CHAIN AUDIT');
  console.log('======================================');
  console.log('Going through EVERY problematic evolution chain for approval.\n');
  
  // Get all Pokemon grouped by evolution chain
  const { data: allPokemon, error } = await supabase
    .from('pokemon')
    .select('name, pokedex_number, evolution_chain_id, evolution_stage, region')
    .not('evolution_chain_id', 'is', null)
    .order('evolution_chain_id', { ascending: true })
    .order('pokedex_number', { ascending: true });
    
  if (error) {
    console.error('Error fetching Pokemon:', error);
    return;
  }
  
  // Group by chain
  const chainGroups = {};
  allPokemon.forEach(p => {
    if (!chainGroups[p.evolution_chain_id]) {
      chainGroups[p.evolution_chain_id] = [];
    }
    chainGroups[p.evolution_chain_id].push(p);
  });
  
  // Filter to only problematic chains
  const problematicChains = Object.entries(chainGroups).filter(([chainId, pokemon]) => {
    const regions = [...new Set(pokemon.map(p => p.region || 'kanto'))];
    const hasAlternateForms = pokemon.some(p => p.name.includes('-'));
    const isLarge = pokemon.length > 4;
    
    return regions.length > 1 || hasAlternateForms || isLarge;
  });
  
  console.log(`Found ${problematicChains.length} problematic chains out of ${Object.keys(chainGroups).length} total chains.\n`);
  
  // Review each problematic chain
  for (const [chainId, pokemon] of problematicChains) {
    const result = await reviewEvolutionChain(parseInt(chainId), pokemon);
    
    if (result === 'quit') {
      break;
    }
  }
  
  // Show summary
  console.log('\n📋 AUDIT SUMMARY');
  console.log('================');
  console.log(`Reviewed: ${problematicChains.length} chains`);
  console.log(`Approved fixes: ${approvedFixes.length}`);
  
  if (approvedFixes.length > 0) {
    console.log('\n✅ APPROVED FIXES:');
    approvedFixes.forEach((fix, i) => {
      console.log(`${i + 1}. Chain ${fix.chainId}: ${fix.type}`);
      if (fix.type === 'split_by_region') {
        Object.entries(fix.regionGroups).forEach(([region, names]) => {
          console.log(`   ${region}: ${names.join(' → ')}`);
        });
      } else if (fix.type === 'custom') {
        console.log(`   Description: ${fix.description}`);
      }
    });
    
    const implement = await askQuestion('\n🚀 Implement all approved fixes? (y/n): ');
    if (implement === 'y' || implement === 'yes') {
      console.log('🔧 Implementation would go here...');
      console.log('⚠️  For now, just showing what would be done.');
    }
  }
  
  rl.close();
}

comprehensiveEvolutionAudit().catch(console.error);
