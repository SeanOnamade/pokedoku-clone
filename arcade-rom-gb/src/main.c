#include <gb/gb.h>
#include <gbdk/console.h>
#include <stdio.h>
#include "pokemon_data.h"

// Simple 3x3 grid demo for proof-of-run

#define GRID_W 3
#define GRID_H 3

// Row constraints: Types (1=Fire,2=Water,3=Grass)
static const UINT8 ROW_CONS[GRID_H] = {1, 2, 3};
// Column constraints: Generations (1..3)
static const UINT8 COL_CONS[GRID_W] = {1, 2, 3};

static UINT8 cursor_x = 0;
static UINT8 cursor_y = 0;
static INT16 cells[GRID_H][GRID_W]; // -1 empty, else index into POKEMON_GB

static void draw_title(void) {
	cls();
	printf("POKEDOKU GB\n\nPress START\n");
}

static void draw_grid(void) {
	cls();
	printf("POKEDOKU GB\n");
	printf("Types: F/W/G  | Cols: Gen1/2/3\n\n");
	for (UINT8 y = 0; y < GRID_H; y++) {
		for (UINT8 x = 0; x < GRID_W; x++) {
			UINT8 selected = (x == cursor_x && y == cursor_y);
			char c = (cells[y][x] >= 0) ? 'O' : '.';
			if (selected) {
				printf("[%c]", c);
			} else {
				printf(" %c ", c);
			}
		}
		switch (ROW_CONS[y]) {
			case 1: printf("  <- Fire\n"); break;
			case 2: printf("  <- Water\n"); break;
			case 3: printf("  <- Grass\n"); break;
			default: printf("\n");
		}
	}
	printf("\nCols: Gen1 Gen2 Gen3\n");
	printf("D-Pad move, A choose, B clear\n");
}

static UINT8 matches_constraints(const PokemonGB *p, UINT8 row, UINT8 col) {
	if (!p) return 0;
	if (p->type_primary != ROW_CONS[row]) return 0;
	if (p->generation != COL_CONS[col]) return 0;
	return 1;
}

static INT16 choose_pokemon_for_cell(UINT8 row, UINT8 col) {
	UINT8 indices[27];
	UINT8 count = 0;
	for (UINT8 i = 0; i < POKEMON_GB_COUNT; i++) {
		if (matches_constraints(&POKEMON_GB[i], row, col)) {
			indices[count++] = i;
			if (count >= sizeof(indices)) break;
		}
	}
	if (count == 0) return -1;

	UINT8 sel = 0;
	while (1) {
		cls();
		printf("Choose (%u)\n\n", count);
		for (UINT8 k = 0; k < count; k++) {
			printf(k == sel ? "> " : "  ");
			printf("%s\n", POKEMON_GB[indices[k]].name);
		}
		printf("\nA=OK  B=Cancel\n");

		UINT8 keys = joypad();
		if (keys & J_UP) { if (sel > 0) sel--; waitpadup(); }
		if (keys & J_DOWN) { if (sel + 1 < count) sel++; waitpadup(); }
		if (keys & J_A) { waitpadup(); return indices[sel]; }
		if (keys & J_B) { waitpadup(); return -1; }
		wait_vbl_done();
	}
}

void main(void) {
	// Keep LCD off while preparing VRAM text to avoid blank/tearing
	DISPLAY_OFF;
	SHOW_BKG;
	// Title screen
	draw_title();
	DISPLAY_ON;
	waitpad(J_START);
	waitpadup();

	// Init cells
	for (UINT8 y = 0; y < GRID_H; y++)
		for (UINT8 x = 0; x < GRID_W; x++)
			cells[y][x] = -1;

	draw_grid();

	while (1) {
		// Ensure LCD is on during loop (some emus power-manage)
		if (!(LCDC_REG & LCDCF_ON)) DISPLAY_ON;
		UINT8 keys = joypad();
		if (keys & J_LEFT) {
			if (cursor_x > 0) cursor_x--;
			draw_grid();
			waitpadup();
		}
		if (keys & J_RIGHT) {
			if (cursor_x + 1 < GRID_W) cursor_x++;
			draw_grid();
			waitpadup();
		}
		if (keys & J_UP) {
			if (cursor_y > 0) cursor_y--;
			draw_grid();
			waitpadup();
		}
		if (keys & J_DOWN) {
			if (cursor_y + 1 < GRID_H) cursor_y++;
			draw_grid();
			waitpadup();
		}
		if (keys & J_A) {
			INT16 idx = choose_pokemon_for_cell(cursor_y, cursor_x);
			if (idx >= 0) {
				cells[cursor_y][cursor_x] = idx;
			}
			draw_grid();
			waitpadup();
		}
		if (keys & J_B) {
			cells[cursor_y][cursor_x] = -1;
			draw_grid();
			waitpadup();
		}
		wait_vbl_done();
	}
}


