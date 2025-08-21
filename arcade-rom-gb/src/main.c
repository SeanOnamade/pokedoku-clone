#include <gb/gb.h>
#include <gbdk/console.h>
#include <stdio.h>

// Simple 3x3 grid demo for proof-of-run

#define GRID_W 3
#define GRID_H 3

static UINT8 cursor_x = 0;
static UINT8 cursor_y = 0;
static UINT8 cells[GRID_H][GRID_W]; // 0 empty, 1 X

static void draw_title(void) {
	cls();
	printf("POKEDOKU GB\n\nPress START\n");
}

static void draw_grid(void) {
	cls();
	printf("POKEDOKU GB\n\n");
	for (UINT8 y = 0; y < GRID_H; y++) {
		for (UINT8 x = 0; x < GRID_W; x++) {
			UINT8 selected = (x == cursor_x && y == cursor_y);
			char c = cells[y][x] ? 'X' : '.';
			if (selected) {
				printf("[%c]", c);
			} else {
				printf(" %c ", c);
			}
		}
		printf("\n");
	}
	printf("\nD-Pad move, A toggle, B clear\n");
}

// Minimal build: no constraint menu / selection logic

void main(void) {
	SHOW_BKG;
	DISPLAY_ON;
	// Title screen
	draw_title();
	waitpad(J_START);
	waitpadup();

	// Init cells
	for (UINT8 y = 0; y < GRID_H; y++)
		for (UINT8 x = 0; x < GRID_W; x++)
			cells[y][x] = 0;

	draw_grid();

	while (1) {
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
			cells[cursor_y][cursor_x] = 1;
			draw_grid();
			waitpadup();
		}
		if (keys & J_B) {
			cells[cursor_y][cursor_x] = 0;
			draw_grid();
			waitpadup();
		}
		wait_vbl_done();
	}
}


