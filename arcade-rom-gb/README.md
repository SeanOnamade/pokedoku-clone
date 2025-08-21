Pokédoku GB (Game Boy ROM)

A minimal Game Boy ROM that shows a 3x3 grid to prove an end-to-end ROM pipeline for Batocera. Drop the built `pokedoku.gb` into `roms/gb` on Batocera and it will appear as a Game Boy game.

Build Options

- GitHub Actions: the repository includes a workflow that builds the ROM and uploads it as an artifact.
- Local via GBDK-2020: install GBDK-2020 and run `make` in this directory.

Using GitHub Actions

1. Push the branch.
2. In GitHub → Actions → "Build Game Boy ROM" the run will build automatically.
3. Download the artifact `pokedoku.gb`.

Local Build (optional)

- Install GBDK-2020: see `https://github.com/gbdk-2020/gbdk-2020/releases`
- Set `GBDK_HOME` to your install path and ensure `$GBDK_HOME/bin` is on PATH.
- From this directory, run:

```
make clean && make
```

Output: `pokedoku.gb`

Deploy to Batocera

- Copy `pokedoku.gb` to `\\BATOCERA\share\roms\gb` (Windows) or `/userdata/roms/gb` (SSH).
- Refresh the gamelist; the ROM should appear under Game Boy.

Controls (demo)

- D-Pad: Move cursor within the 3x3 grid
- A: Toggle X in cell
- B: Clear cell
- START: Start from title screen

This is a minimal proof-of-run. We can iterate to add Pokédoku gameplay next.


