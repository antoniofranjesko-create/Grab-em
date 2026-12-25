# Grab 'Em by the Whisker

An online playtest build of the rat army, dice and cheese-stealing card game. 3 to 6 players, each on their own phone or laptop. Rules v0.9.

- `npm install`, then `npm start`. It runs on http://localhost:3000. `npm test` checks the rules, plays 600 computer-only games (a few minutes) and runs a table with several people.
- `game/config.js`: every number worth changing after a playtest (cheese to win, hand size, timers).
- `game/cards.js`: the deck and the text on the cards.
- `game/fight.js`: dice, abilities and totals. `game/engine.js`: turns and everything players choose. `game/bots.js`: computer players.
- `server.js`: tables, clocks and what each player is allowed to see. `public/`: the screens and art.
- `/version` shows the live build. `/log/CODE` downloads a table's playtest notes. Tables are kept in memory, so a restart clears them.

Fonts: Londrina Solid and Atkinson Hyperlegible, both under the SIL Open Font License (see `public/fonts`).
