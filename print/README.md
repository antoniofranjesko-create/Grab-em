# Printable cards

The two PDFs are the current deck: 44 × 67 mm cards, for 45 × 68 mm mini Euro sleeves. Print at 100%.

`source/deck14.py` builds them. It reads the dice and words from `game/cards.js`, so the cards always match the online game. The pictures are drawn by the other files in `source`. The scripts expect to sit in `/home/claude/art2`, with `data6.py` and `cards_v8.txt` in `/home/claude/sim`, and need Python with Playwright and the Londrina Solid and Atkinson Hyperlegible fonts from Fontsource.
