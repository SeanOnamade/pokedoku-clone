# 🕹️ Deploy to Benjamin's Arcade - Simple Guide

## 🎯 **TL;DR: What You Need to Do**

1. **Commit and push** this code to GitHub
2. **Download the built ROM** from GitHub Actions
3. **Copy 2 things** to Benjamin's network drive
4. **Done!** Game appears in arcade menu

---

## 📋 **Step-by-Step Instructions**

### **Step 1: Trigger the Build**

```bash
# Commit and push the arcade ROM code
git add .
git commit -m "Ready for arcade deployment"
git push origin arcade-rom-development
```

This will automatically:
- ✅ Extract all 1,177 Pokemon from your Supabase
- ✅ Build the ARM64 executable for Raspberry Pi 5
- ✅ Create the complete deployment package
- ✅ Package everything for Batocera

### **Step 2: Download the Built ROM**

1. Go to your GitHub repository
2. Click **"Actions"** tab
3. Find the **"Build Pokédoku Arcade ROM"** workflow
4. Click the latest successful run
5. Download **"pokedoku-arcade-release"** artifact
6. Extract the `pokedoku-arcade-batocera.tar.gz` file

You'll get:
```
pokedoku-arcade/          # Game folder
├── PokedokuArcade       # ARM64 executable (the actual game)
├── pokedoku-arcade.sh   # Launcher script
├── README.md            # Documentation
└── CONTROLS.md          # Control instructions

pokedoku-arcade.port     # Batocera configuration file
```

### **Step 3: Copy to Benjamin's Arcade**

**Method A: Network Drive (Easiest)**
```bash
# Copy game folder
cp -r pokedoku-arcade \\batocera\userdata\roms\ports\

# Copy port configuration  
cp pokedoku-arcade.port \\batocera\userdata\roms\ports\
```

**Method B: SSH**
```bash
# Copy game folder
scp -r pokedoku-arcade root@batocera.local:/userdata/roms/ports/

# Copy port configuration
scp pokedoku-arcade.port root@batocera.local:/userdata/roms/ports/
```

**Method C: USB Drive**
1. Copy both items to USB drive
2. Plug into Raspberry Pi
3. Move files to `/userdata/roms/ports/` using Batocera file manager

### **Step 4: Restart and Play!**

1. **Restart EmulationStation** on the Raspberry Pi
2. **Navigate to "Ports"** section in the menu
3. **"Pokédoku Arcade"** appears in the list
4. **Launch and play!** 🎮

---

## 🎮 **What Benjamin Will See**

### **In the Ports Menu:**
- **Game Name**: "Pokédoku Arcade"
- **Description**: "Pokemon puzzle game for arcade"
- **Category**: Puzzle

### **Game Features:**
- ✅ **Random puzzles** with 2x2, 3x3, 4x4 grids
- ✅ **Three difficulty levels** (Easy, Medium, Hard)
- ✅ **1,177 Pokemon** with complete constraint validation
- ✅ **Arcade controls** (joystick + 6 buttons)
- ✅ **CRT effects** (scanlines, glow, flicker)
- ✅ **Attract mode** when idle
- ✅ **Classic arcade sounds** (procedurally generated)

### **Controls:**
```
🕹️ Joystick: Navigate grid/menus
🅰 Button 1: Select Pokemon
🅱 Button 2: Cancel/Back
🅲 Button 3: New Puzzle  
🅳 Button 4: Pokédex (placeholder)
🅴 Button 5: Change Difficulty
🅵 Button 6: Change Grid Size
```

---

## 🔧 **If Something Goes Wrong**

### **Game doesn't appear in menu:**
- Check file permissions: `chmod +x pokedoku-arcade.port`
- Restart EmulationStation: SSH and run `systemctl restart emulationstation`

### **Game won't launch:**
- Check executable permissions: `chmod +x pokedoku-arcade/PokedokuArcade`
- Test directly: SSH and run `cd /userdata/roms/ports/pokedoku-arcade && ./PokedokuArcade`

### **Controls don't work:**
- Verify joystick is detected: `jstest /dev/input/js0`
- Check Batocera controller settings

### **No Pokemon data:**
- The GitHub Action should handle this automatically
- If needed, check that Supabase credentials are in GitHub Secrets

---

## 🎯 **That's It!**

**Seriously, it's that simple:**

1. **Push code** → GitHub builds ARM64 ROM automatically
2. **Download package** → Everything pre-configured for Batocera  
3. **Copy 2 items** → Game folder + .port file
4. **Restart** → Game appears in arcade menu

**Your web app is now a real arcade game!** 🚀🎮

---

## 📞 **Support**

If you need help:
1. Check the GitHub Actions build log for errors
2. Verify network drive access to Benjamin's Raspberry Pi
3. Test SSH connection: `ssh root@batocera.local`
4. Check Batocera logs: `journalctl -f`

The most common issue is file permissions - make sure both the executable and .port file are executable (`chmod +x`).
