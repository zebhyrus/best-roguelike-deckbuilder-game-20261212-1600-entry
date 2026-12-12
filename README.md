# The Ninth Gale

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/zebhyrus/best-roguelike-deckbuilder-game-20261212-1600-entry/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/zebhyrus/best-roguelike-deckbuilder-game-20261212-1600-entry/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

The Ninth Gale is a complete roguelike deckbuilder in plain canvas and
JavaScript, no libraries and no network. You are the keeper of a storm
lighthouse, climbing ten branching landings of fights, elites, rest
landings, shops and strange events to the lamp room, where the Mother of
Squalls waits. Every turn you draw 5 cards from a deck you build as you
climb and spend 3 Energy playing them, while each enemy's intent (attack,
buff, debuff or defend, with exact numbers) hangs over its head before you
end the turn. The deck's heart is a combo: splash foes Soaked, then
electric cards hit far harder and can stun. Thirty-one original cards across
attack, skill and power, eight relics, seven enemy kinds plus the boss,
card rewards after every win, upgrades, card removal, and a run end screen
with your final deck and score. All art is drawn in code and all sound is
synthesized WebAudio, so the game plays offline from its own files.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome. Or serve `game/` with
any static server. `?seed=N` fixes the tower, the draws and the rewards.

## How to play

- Click a glowing room on the tower map to climb: fight, elite, rest,
  shop or event. Every road ends at the boss in the lamp room.
- In combat, click a card (or press its number key 1-9), then click a
  target enemy if asked. Space or Enter, or the END TURN button, ends
  your turn and the shown intents happen.
- Block absorbs the incoming damage the button warns you about. Soaked
  enemies take bonus electric damage; Lightning Rod stuns a Soaked foe.
- After a win, choose 1 of 3 cards (or skip). Elites drop relics. Rest to
  heal or forge a card into its + version. Shops sell cards and relics
  and remove one card from your deck.
- D views your deck, H opens help, P pauses, M mutes. Win or fall, the
  end screen lists your final deck and score, and R starts a new run.

## Layout

- `game/src/cards-data.js` — 30 cards, starter deck, 8 relics, upgrade math
- `game/src/enemies-data.js` — 7 enemy kinds plus boss, intent patterns
- `game/src/tower-map.js` — branching map generation, reachable rooms
- `game/src/run-engine.js` — pure run logic: combat, rewards, rest, shop, events
- `game/src/render.js` — every screen, keeper and enemy art, cards, hitboxes
- `game/src/audio.js` — synthesized WebAudio storm, cards and bells
- `game/src/shots.js` — screenshot scenes staged by autopilot through real play
- `game/src/main.js` — boot, loop, mouse and keyboard input, floating numbers
- `game/src/config.js` — run constants and palette
- `game/src/random.js` — seeded RNG so runs replay from one seed

---

<sub>Entered on [make.fun](https://make.fun/?ref=9srzvfjv&utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
