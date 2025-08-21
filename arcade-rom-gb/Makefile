# Minimal Makefile for GBDK-2020

GBDK_HOME ?= $(HOME)/gbdk
LCC := $(GBDK_HOME)/bin/lcc

TARGET := pokedoku
OUT := $(TARGET).gb

SRC := src/main.c src/pokemon_data.c

all: $(OUT)

$(OUT): $(SRC)
	$(LCC) -Wa-l -Wl-m -Wl-j -o $(OUT) $(SRC)

clean:
	rm -f $(OUT) *.ihx *.noi *.map *.sym *.o

.PHONY: all clean


