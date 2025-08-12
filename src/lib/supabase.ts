import { createClient } from '@supabase/supabase-js';
import { Pokemon } from '@/types';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// Create a function to get the Supabase client safely
function createSupabaseClient() {
  if (!supabaseUrl || !supabaseAnonKey) {
    console.warn('⚠️  Supabase environment variables not configured.');
    console.warn('📝 Create .env.local with NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY');
    
    // Return a dummy client that throws helpful errors
    return {
      from: () => ({
        select: () => ({ 
          data: null, 
          error: { message: 'Supabase not configured - missing environment variables' }
        }),
        insert: () => ({ 
          data: null, 
          error: { message: 'Supabase not configured - missing environment variables' }
        }),
        update: () => ({ 
          data: null, 
          error: { message: 'Supabase not configured - missing environment variables' }
        }),
        delete: () => ({ 
          data: null, 
          error: { message: 'Supabase not configured - missing environment variables' }
        }),
      }),
      auth: {
        signInWithPassword: () => ({ 
          data: null, 
          error: { message: 'Supabase not configured - missing environment variables' }
        }),
        signUp: () => ({ 
          data: null, 
          error: { message: 'Supabase not configured - missing environment variables' }
        }),
        signOut: () => ({ 
          error: { message: 'Supabase not configured - missing environment variables' }
        }),
        getSession: () => ({ 
          data: { session: null }, 
          error: null 
        }),
        onAuthStateChange: () => ({ 
          data: { subscription: { unsubscribe: () => {} } }, 
          error: null 
        }),
        resetPasswordForEmail: () => ({ 
          data: null, 
          error: { message: 'Supabase not configured - missing environment variables' }
        }),
        updateUser: () => ({ 
          data: null, 
          error: { message: 'Supabase not configured - missing environment variables' }
        }),
        resendOtp: () => ({ 
          data: null, 
          error: { message: 'Supabase not configured - missing environment variables' }
        }),
      }
    } as any;
  }
  
  return createClient(supabaseUrl, supabaseAnonKey);
}

export const supabase = createSupabaseClient();

// Auth helpers
export async function signInWithEmail(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  return { data, error };
}

export async function signUpWithEmail(email: string, password: string) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
  });
  return { data, error };
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  return { error };
}

export async function getCurrentUser() {
  const { data: { session } } = await supabase.auth.getSession();
  return session?.user ?? null;
}

// Pokemon database types
export interface SupabasePokemon {
  id: number;
  pokedex_number: number;
  name: string;
  display_name: string;
  types: string[];
  generation: number;
  region: string;
  is_legendary: boolean;
  is_mythical: boolean;
  color?: string;
  evolves_from?: string;
  evolution_stage: 'basic' | 'first' | 'second' | 'final';
  sprite_url?: string;
  height?: number;
  weight?: number;
  base_stats?: {
    hp: number;
    attack: number;
    defense: number;
    special_attack: number;
    special_defense: number;
    speed: number;
  };
  abilities?: string[];
  // Special category fields
  is_baby?: boolean;
  is_starter?: boolean;
  is_ultra_beast?: boolean;
  is_fossil?: boolean;
  base_stat_total?: number;
  created_at: string;
  updated_at: string;
}

// Type conversion utility
export function convertSupabasePokemonToPokemon(sp: SupabasePokemon): Pokemon {
  // Calculate base stat total from individual stats
  const stats = sp.base_stats ? {
    hp: sp.base_stats.hp,
    attack: sp.base_stats.attack,
    defense: sp.base_stats.defense,
    special_attack: sp.base_stats.special_attack,
    special_defense: sp.base_stats.special_defense,
    speed: sp.base_stats.speed
  } : {
    hp: 0, attack: 0, defense: 0, special_attack: 0, special_defense: 0, speed: 0
  };
  
  const baseStatTotal = stats.hp + stats.attack + stats.defense + 
                       stats.special_attack + stats.special_defense + stats.speed;

  return {
    id: sp.pokedex_number,
    name: sp.name,
    types: sp.types,
    generation: sp.generation,
    region: sp.region,
    height: sp.height || 0,
    weight: sp.weight || 0,
    stats,
    evolution_chain_id: 0,
    evolution_stage: sp.evolution_stage || 'unknown',
    abilities: sp.abilities || [],
    hidden_ability: '',
    sprite_url: sp.sprite_url || '',
    color: sp.color || 'unknown',
    is_legendary: sp.is_legendary,
    is_mythical: sp.is_mythical,
    // Special category fields
    is_baby: sp.is_baby || false,
    is_starter: sp.is_starter || false,
    is_ultra_beast: sp.is_ultra_beast || false,
    is_fossil: sp.is_fossil || false,
    base_stat_total: baseStatTotal
  };
}

// Pokemon database functions
export async function searchPokemon(query: string, limit: number = 10): Promise<SupabasePokemon[]> {
  // Try RPC function first
  const { data: rpcData, error: rpcError } = await supabase
    .rpc('search_pokemon', { 
      search_term: query.toLowerCase(), 
      limit_count: limit 
    });

  if (!rpcError && rpcData) {
    return rpcData;
  }

  // Fallback to direct table query if RPC function doesn't exist
  console.log('🔄 RPC search failed, using direct table query fallback');
  const { data, error } = await supabase
    .from('pokemon')
    .select(`
      id,
      pokedex_number,
      name,
      display_name,
      types,
      generation,
      region,
      height,
      weight,
      base_stats,
      abilities,
      is_legendary,
      is_mythical,
      sprite_url,
      evolves_from,
      evolution_stage,
      created_at,
      updated_at
    `)
    .or(`name.ilike.%${query}%,display_name.ilike.%${query}%`)
    .order('name')
    .limit(limit);

  if (error) {
    console.error('Error searching Pokemon:', error);
    return [];
  }

  return data || [];
}

export async function getPokemonByConstraints(
  constraints: { [key: string]: any },
  limit: number = 100
): Promise<SupabasePokemon[]> {
  let query = supabase.from('pokemon').select('*');
  
  // Apply type constraints
  if (constraints.types) {
    query = query.overlaps('types', constraints.types);
  }
  
  // Apply generation constraint
  if (constraints.generation) {
    query = query.eq('generation', constraints.generation);
  }
  
  // Apply region constraint
  if (constraints.region) {
    query = query.eq('region', constraints.region);
  }
  
  // Apply legendary constraint
  if (constraints.is_legendary !== undefined) {
    query = query.eq('is_legendary', constraints.is_legendary);
  }
  
  // Apply mythical constraint
  if (constraints.is_mythical !== undefined) {
    query = query.eq('is_mythical', constraints.is_mythical);
  }
  
  // Apply evolution stage constraint
  if (constraints.evolution_stage) {
    query = query.eq('evolution_stage', constraints.evolution_stage);
  }
  
  query = query.limit(limit);
  
  const { data, error } = await query;
  
  if (error) {
    console.error('Error fetching Pokemon by constraints:', error);
    return [];
  }
  
  return data || [];
}

// Simple cache for getAllPokemon to avoid repeated expensive calls
let pokemonCache: SupabasePokemon[] | null = null;
let cacheTimestamp: number | null = null;
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

export async function getAllPokemon(limit: number = 5000): Promise<SupabasePokemon[]> {
  // Check cache first
  if (pokemonCache && cacheTimestamp && (Date.now() - cacheTimestamp < CACHE_DURATION)) {
    console.log(`📊 getAllPokemon using cached data (${pokemonCache.length} Pokemon)`);
    return pokemonCache;
  }
  
  // Use pagination to ensure we get ALL Pokemon, not just 1000
  const allPokemon: SupabasePokemon[] = [];
  let hasMore = true;
  let offset = 0;
  const batchSize = 1000; // Supabase seems to have a 1000-row limit
  
  while (hasMore && allPokemon.length < limit) {
    const { data, error } = await supabase
      .from('pokemon')
      .select('*')
      .order('name')
      .range(offset, offset + batchSize - 1);
    
    if (error) {
      console.error('Error fetching Pokemon batch:', error);
      break;
    }
    
    if (data && data.length > 0) {
      allPokemon.push(...data);
      offset += batchSize;
      hasMore = data.length === batchSize; // If we got less than batch size, we're done
    } else {
      hasMore = false;
    }
  }
  
  console.log(`📊 getAllPokemon loaded ${allPokemon.length} total Pokemon including regional forms`);
  
  // Update cache
  pokemonCache = allPokemon;
  cacheTimestamp = Date.now();
  
  return allPokemon;
}

export async function getPokemonById(id: number): Promise<SupabasePokemon | null> {
  const { data, error } = await supabase
    .from('pokemon')
    .select('*')
    .eq('pokedex_number', id)
    .single();
    
  if (error) {
    console.error('Error fetching Pokemon by ID:', error);
    return null;
  }
  
  return data;
}

// Check if database is populated
export async function isDatabasePopulated(): Promise<boolean> {
  const { count, error } = await supabase
    .from('pokemon')
    .select('*', { count: 'exact', head: true });
    
  if (error) {
    console.error('Error checking database status:', error);
    return false;
  }
  
  return (count || 0) > 100; // Consider populated if we have more than 100 Pokemon
}