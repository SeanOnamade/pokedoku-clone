# 🏆 **How to Add New Achievements**

## 🚀 **Method 1: Using the Direct Script (Easiest)**

### **Step 1: Edit the Achievement Definition**
Open `scripts/create-achievements-direct.mjs` and add your new achievement to the `achievements` array:

```javascript
// Add this to the achievements array around line 30
{
  id: 'my_new_achievement',           // Unique ID (lowercase, underscores)
  name: 'My Amazing Achievement',      // Display name
  description: 'Do something amazing in puzzles', // Description
  category: 'special',                 // Category: collection, type, generation, special
  emoji: '🎉',                        // Achievement emoji badge
  rarity: 'rare',                     // Rarity: common, rare, epic, legendary
  requirements: {                     // Requirements object (varies by type)
    category: 'legendary',            // For special category achievements
    unique_pokemon: true              // Count unique Pokemon only
  },
  total_required: 5,                  // Number needed to complete
  sort_order: 50                      // Display order (higher = later)
}
```

### **Step 2: Run the Script**
```bash
node scripts/create-achievements-direct.mjs
```

---

## 🎯 **Achievement Categories & Requirements**

### **Collection Achievements**
For specific Pokemon combinations:
```javascript
{
  category: 'collection',
  requirements: { 
    pokemon_ids: [144, 145, 146]  // Specific Pokemon IDs required
  },
  total_required: 3
}
```

### **Type Achievements** 
For type-based challenges:
```javascript
// All types
{
  category: 'type',
  requirements: { 
    types: ['fire', 'water', 'grass', ...] // All types needed
  },
  total_required: 18
}

// Specific type expert
{
  category: 'type',
  requirements: { 
    type: 'fire',           // Single type
    unique_pokemon: true    // Count unique Pokemon
  },
  total_required: 10
}
```

### **Generation Achievements**
For generation-based challenges:
```javascript
// All generations
{
  category: 'generation',
  requirements: { 
    generations: [1,2,3,4,5,6,7,8,9] // All generations
  },
  total_required: 9
}

// Single generation purist
{
  category: 'generation',
  requirements: { 
    generation: 1,          // Specific generation
    puzzle_count: true      // Count completed puzzles
  },
  total_required: 10
}
```

### **Special Category Achievements**
For Pokemon categories:
```javascript
{
  category: 'special',
  requirements: { 
    category: 'fossil',     // Options: fossil, baby, legendary, mythical
    unique_pokemon: true
  },
  total_required: 5
}
```

---

## 🎨 **Achievement Design Guidelines**

### **Rarity Levels:**
- **Common** 🟢: Easy, starter achievements (5-10 requirement)
- **Rare** 🔵: Moderate challenge (3-5 specific Pokemon, all generations)  
- **Epic** 🟣: Significant challenge (legendary trios, 10+ unique)
- **Legendary** 🟡: Ultimate challenge (Type Master = all 18 types)

### **Good Achievement Ideas:**
- **Theme Collections**: "Eeveelutions" (all Eevee evolutions)
- **Stat Challenges**: "Heavy Hitters" (use 10 Pokemon over 100 attack)
- **Region Mastery**: "Kanto Champion" (use 20 different Kanto Pokemon)
- **Type Synergy**: "Dual Masters" (use 5 dual-type combinations)
- **Evolution Chains**: "Evolution Expert" (use complete evolution lines)

### **Emoji Selection:**
- 🐦 Flying/Bird themes
- 🔥 Fire themes  
- 💧 Water themes
- 🌿 Grass themes
- ⚡ Electric themes
- 🏔️ Ice/Mountain themes
- 👑 Legendary themes
- 🎯 Challenge/Skill themes

---

## 🛠️ **Method 2: Direct Database Insert**

### **Option A: Supabase Dashboard**
1. Go to Supabase Dashboard → Table Editor → `achievements`
2. Click "Insert" → "Insert row"
3. Fill in all fields according to the schema
4. Click "Save"

### **Option B: SQL Insert**
Run this in Supabase SQL Editor:
```sql
INSERT INTO achievements (
  id, name, description, category, emoji, rarity, 
  requirements, total_required, sort_order
) VALUES (
  'my_achievement',
  'My Achievement Name',
  'Achievement description',
  'special',
  '🎉',
  'rare',
  '{"category": "legendary", "unique_pokemon": true}',
  5,
  50
);
```

---

## 🧪 **Testing New Achievements**

### **After Adding:**
1. **Complete a puzzle** that should trigger progress
2. **Check console** for `🏆 New achievements unlocked` or `📈 Progress Made!`
3. **Visit `/profile`** → **Achievements tab** to see the new achievement
4. **Verify progress** is calculating correctly

### **Debug Commands:**
```javascript
// In browser console, check all achievements:
fetch('/api/achievements').then(r => r.json()).then(console.log)

// Check your progress:  
fetch('/api/user/achievements').then(r => r.json()).then(console.log)
```

---

## 📚 **Advanced: Custom Logic**

### **For Complex Requirements:**
If you need custom achievement logic, modify `src/lib/achievements.ts`:

1. **Add new requirement type** in `calculateProgress()` method
2. **Add helper method** for your specific calculation
3. **Test thoroughly** with various Pokemon combinations

### **Example Custom Logic:**
```javascript
// In calculateProgress() method, add new case:
case 'custom':
  if (req.custom_type === 'stat_based') {
    const count = await this.getHighStatCount(req.stat, req.threshold, allPokemonUsed);
    return { current: count, data: { stat: req.stat } };
  }
  break;
```

---

## 🎯 **Best Practices**

1. **Start Simple**: Begin with collection or type-based achievements
2. **Test Thoroughly**: Complete puzzles to verify achievement triggers
3. **User Feedback**: Make descriptions clear and motivating
4. **Balanced Difficulty**: Mix easy and challenging achievements
5. **Themed Groups**: Create related achievements that work together
6. **Future-Proof**: Consider how new Pokemon/types might affect achievements

**Your achievement system is designed to be easily extensible!** 🚀✨
