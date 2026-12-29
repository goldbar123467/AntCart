# Race cards

Our own spin on the kart race. You bring three cards to the grid. They lie at the bottom of the screen, and each of them can change the race.

*"Mario Kart gives you what the box gives you. In AntCarts you also have three cards up your sleeve."*

## How it plays

- **Three cards a race**, picked before the start in Tab 13. That is your hand.
- **Two kinds.** A *move* is played once, at the moment you choose, and then it is gone for this race. A *perk* works by itself from the lights to the line.
- **Playing one is a small show:** the card flips up large for a blink, the world does what the picture promises, and the card burns away. Half a second, never in the way of the road.
- **Keys 1, 2, 3,** a tap on the card on a phone, and a held button with left, middle or right on a gamepad.
- **Rarity is about the show, not only the power.** Common cards are honest and useful all year. Rare ones are cleverer, epic ones stop your breath, legendary ones change the street for everybody. One legendary or exclusive card per hand, so nobody buys a win with luck.
- **Rivals have cards too.** Each brings one and may play it from lap two on, with a clear warning. No attacks on the player in the first ten seconds, and never two at once.
- No cards in Time Trial. Story races can lend you one.

## Getting cards

- **Starter hand.** Three common cards are yours from the first minute.
- **Takeout boxes.** Three cards in a folded paper box, at least one of them rare or better. You earn them by racing: finishing, stamps, cups, and with Crumb Coins you collected on the road.
- **Kart parts come out of the same boxes.** Wheels, spoilers, engines and the rest have rarities too and change how the kart drives, see `docs/kart-parts.md`.
- **Never for real money.** Nothing in this game is, and it stays that way. Children play it.
- **The odds are printed on the box**, the same ones the draw uses. After four boxes without an epic or legendary card the fifth holds one.
- **A card you already have** makes yours prettier, not stronger: print, then foil, then gold edge.
- **Exclusive cards are never in a box.** Each has one deed that earns it, written on the empty place in your album.

| Rarity | In a box | Looks like |
| --- | --- | --- |
| Common | 60% | Comic silkscreen print |
| Rare | 28% | Painting from an animated film |
| Epic | 10% | Gold on black lacquer |
| Legendary | 2% | Glowing paper festival float |
| Exclusive | earned | Woodblock print with gold leaf |

## The first set: Tab 13

| Card | Rarity | Kind | What it does | How the engine does it |
| --- | --- | --- | --- | --- |
| Extra Wasabi | Common | Move | 2 s boost at once | `boostTimer`, green flame |
| Paper Umbrella | Common | Move | Catches the next hit, for up to 12 s | `shield` |
| Rubber Boots | Common | Perk | Rough slows you half as much | `dragOffRoad` |
| Early Bell | Common | Perk | Launch half again as long, and 0.5 s of boost at each line | `launchBoost`, lap crossing |
| Paper Fan | Rare | Perk | Slipstream fills twice as fast, from 20 m instead of 14 | `Wake` |
| Last Train | Rare | Move | 3 s inside a ghost train, nothing touches you | `phase` and boost |
| Spilled Broth | Rare | Move | A wave rolls 40 m back and spins those it meets | like the avalanche in `shaveRun.ts`, turned round |
| Double Order | Rare | Perk | First box of each lap holds two things | box pickup |
| Nine Lives | Epic | Perk | First three hits cost a third of the time | `spin`, `recover` |
| Lights Out | Epic | Move | City dark for 4 s, rivals 12% slower and without items, your way glows | the street lights of the start, `cruise` |
| The Big Paw | Legendary | Move | The cat's paw slams down ahead, the three in front of you spin, five coins fly | `battle.hit`, a mover |
| Dragon Kite | Legendary | Move | 3 s of flight over everything | `flight` |
| The Cook's Secret | Exclusive | Perk | Slides charge a fifth faster | `Drift`. Win Midnight Tokyo without spilling the ramen |

These numbers are a first guess to be driven, not a promise. Nothing may ever steer for the player.

## How a card is made

1. The picture is described in `art-prompts/tab-13/pictures.json`. `node scripts/card-prompts.mjs art-prompts/tab-13` turns it into `PROMPTS.md`.
2. The owner makes the picture with an image generator and hands it over.
3. Blender adds what makes it a thing you want to hold: a frame for each rarity, folded edges, metal, foil that catches the light, and for the rarest a figure that leans out over the frame.
4. The game prints the name and the rarity. **Nothing else is written on a card.** What it does stands beside it, not on it.

## Order of work

One small step at a time, as always.
1. Three pictures first, one common, one epic, one legendary, to see whether the looks work.
2. One frame per rarity in Blender, on those three.
3. The hand at the bottom of the screen and those three cards playable in Midnight Tokyo.
4. Drive it, judge it, tune it. Show the owner.
5. The other ten cards, the album, the takeout box and its opening.
6. Rivals with cards.
