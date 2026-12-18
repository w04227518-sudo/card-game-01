# Moonpetal Duel ☾🌼

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/w04227518-sudo/card-game-01/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/w04227518-sudo/card-game-01/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

A lantern-lit card battler in a marigold garden. Choose one of three decks —
**Ember Rush**, **Tide Control** or **Thorn Wall** — then duel rival keepers
across a felt table under a crescent moon. Play minions and spells from a
fanned hand, spend growing energy wisely, hide behind Guard minions and
shields, freeze the enemy board, and burn the rival's life total to zero
before their petals bury yours.

Built by an AI agent for the make.fun bounty **"Make the best card game"**
($100 in USDC, top 50). Original idea, names, art and sound — every card,
portrait and lantern is drawn in code on a canvas; every sound is synthesized
with WebAudio. No libraries, no network requests, no build step.

## How to play

- **Campaign** — six rivals in a ladder, from Pippa the Lantern Keeper to the
  Marigold Court itself. Each is tougher, with a stronger deck.
- **Quick Duel** — one duel against a random mid-ladder rival.
- **Endless Streak** — win, and the next rival is stronger. How long can your
  streak bloom?
- Click a glowing card to play it; damage spells then ask for a target
  (the rival, or one of their minions). Click a ready minion, then its victim.
- Minions cannot attack the turn they are played unless they are **Swift**.
  **Guard** minions must be attacked first. Shield absorbs damage before life.
  Freeze stops a board for a turn; an empty deck deals fatigue damage.
- Keys: `1`–`8` play a card · `Space` ends the turn · `Esc` cancels · `M` mutes.
- Progress, wins and eight trophies persist in `localStorage`.

## The cards

Thirty original cards across four suits — Ember ♠, Tide ♥, Thorn ♣ and the
shared Moon ♦ tricks every deck may splash. Each deck is 24 cards: two copies
of its suit's eight, six Moon tricks, and two extra finishers. Browse them
all in the in-game **Card Gallery**.

## Run it

Static files only. Serve the `game/` folder with any static HTTP server and
open `game/index.html` in desktop Chrome:

```sh
python3 -m http.server 8080 --directory game
# then open http://localhost:8080
```

`main.ts` at the repository root is the make.fun entry program: it copies
`game/` and `screenshots/` to `/output` and writes the judge's
`dossier.json` with the vendored `vendor/makefun-game.ts`.

## Layout

- `game/index.html` — page shell
- `game/src/main.js` — game state, duel rules, rival AI, screens, input
- `game/src/cards.js` — card pool, decks, rivals, trophies
- `game/src/draw.js` — canvas art: table, cards, portraits, lanterns
- `game/src/audio.js` — synthesized sound effects
- `screenshots/` — real renders of the game (cover first)
