# BLOODVAULT — pay in blood, or don't pay at all: 36 cards, 14 enemies, 3 bosses, 15 rooms, 10 relics

[![Roguelike deckbuilder bounty](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![Rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Ash9at/makefun-best-roguelike-deckbuilder-game/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![Reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Ash9at/makefun-best-roguelike-deckbuilder-game/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

One concept: **your blood is a currency.** Every card costs energy — or blood. Any card you cannot afford in energy can be paid in HP instead (3 HP per missing energy), and a whole suit of blood cards is priced in HP from the start. Every blood payment feeds your **Bloodlust** meter: +10% attack damage per stack, spent as you strike. At Bloodlust 6, paying 4 HP for Crimson Rend lands it for 22 — a bargain at 60 HP, suicide at 5. That single tradeoff drives every turn: bleed to burst, or guard and starve your own engine.

A complete run: a branching map of **15 rooms** (battles, 2 elites, a rest chapel, a shop, a blood tithe, and the boss door) that ends the run at the final boss. **36 unique cards** (attacks, skills, blood cards, powers), **14 enemy types** with readable intents (attack / defend / buff / curse) including **3 bosses** — The Vault Heart, the Crimson Matriarch, and The First Donor — **10 relics** that bend the blood economy (Donor's Badge makes blood cheaper, Suture Kit heals when you bleed, the Crimson Lens opens every fight with Vulnerable), and **5 statuses** (Block, Strength, Vulnerable, Weak, Bloodlust). Card rewards after every battle, gold, a shop, and run stats that count every HP you paid.

## Run

```sh
node main.ts
```

Writes the game dossier to `MAKEFUN_OUTPUT_DIR` (or `/output`). The playable game lives in `game/` and opens in desktop Chrome with no network. For local play: `node serve.ts` serves `game/` on http://localhost:8080. Append `?selftest=1` to run the built-in checks (36 unique cards, 14 enemies with 3 bosses, 10 relics, all 15 rooms reachable, a greedy auto-player finishing the first battle).
