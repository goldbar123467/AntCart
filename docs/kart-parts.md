# Kart parts: build your own, like in an RPG

> "There's a bunch of wheels in the game and you can put them on any cart you want. There's separate spoilers. One spoiler can go on a bunch of different carts. The body of a cart can be different. The front spoiler can be different. You can add different modular pieces and really customize and make everything really neat. But also it's kind of like an RPG. When you're customizing your cart, you can see the different traits of your cart, speed, handling, acceleration, all that will change based on what you have. [...] When we get the cards and the loot stuff in, then these parts can have rarity, and then really improve, or maybe common ones, or just a slight improvement on the base versions, to add some real depth to the game."
>
> The owner, 29 December 2026

This is the wish. Everything below is our plan for it, to be driven and tuned.

## The idea

- **Every part fits every kart.** Wheels, front spoiler, rear spoiler, body and the rest are separate things. A kart is a list of parts, saved by their ids.
- **Every part changes the traits,** and you see it at once: put a wheel on the lift, and the bars move, green for more and red for less, before you decide.
- **Parts have a rarity.** The base version of each part comes with the kart and is always yours. Common is a slight improvement on it. The rarer, the more it does, and the more special it looks.
- **Paint, your own pictures, stickers and numbers stay pure looks.** Everybody can make the most beautiful kart in the game with the base parts.

## Traits

| Trait | What you feel | Where the race takes it from |
| --- | --- | --- |
| Speed | Top speed | `maxSpeed` in `tune()` |
| Acceleration | Out of corners and after a hit | `acceleration` |
| Handling | How tight you can turn, worth the most in Tokyo's alleys | `turnRate` |
| Drift | How soon a slide charges | `driftTurnBonus` today follows handling, the charge itself is not a trait yet |
| Weight | Who pushes whom | `mass` |
| Grip on rough | Cutting over noodles and dirt | not a trait yet |

## Slots

| Slot | Mostly for | Usually costs |
| --- | --- | --- |
| Body | the character of the whole kart, weight | |
| Engine | speed | acceleration |
| Exhaust | acceleration, boost | speed |
| Wheels, front and rear | handling, drift, grip on rough | speed |
| Front spoiler | handling | acceleration |
| Rear spoiler | speed, drift | weight |
| Antenna topper, lamps, underglow | looks, with a tiny extra on rare ones | |

## Rarity

| Rarity | Does | Looks like |
| --- | --- | --- |
| Base | comes with the kart | honest scrap: tin, rubber, tape |
| Common | a slight improvement in one trait | the same idea, cleaner and better made |
| Rare | a clear improvement, with a small price in another trait | a second material, a moving piece |
| Epic | two traits, or one with a trick of its own | glows, opens or spins in a boost |
| Legendary | a trait and a rule nobody else has | you know it from forty metres away |
| Exclusive | earned with one deed, never in a box | tells how you got it |

## Rules that keep it fun

1. **Skill beats parts.** First guess: a kart full of legendary parts is worth about two seconds in a race of two and a half minutes. We measure it with `racelog.mjs`, the same driver in both karts.
2. **Trade-offs, not ladders.** There is no best kart, there is a best kart for this map and for the way you drive. Tight Tokyo wants handling, a wide map wants speed.
3. **Rivals build karts too,** and theirs grow with the class you race in, so a better kart does not make the race boring.
4. **Parts are earned by racing,** in the same takeout boxes as the race cards, with the odds printed on them. Never for real money. Children play it.
5. **A part you already have** can be melted down for rivets, or upgrades yours a little.
6. **Time Trial with your own kart, or with the base kart,** so that times can be compared.
7. **Cards and parts work together.** Parts are how your kart *is*. Cards are what you *do* with it. A few belong together, such as Paper Fan and a certain rear spoiler.

## Who builds what

- The kart chat ("Karts: make them the best thing on screen"): the parts, their looks and traits, the garage, the spray room, and `tune()` in `src/game/simulation/roster.ts`. Every part gets a stable id, a slot, a rarity and its traits in one list.
- This side: race cards (`docs/race-cards.md`), the boxes and what lies in them, the driving itself.

Today's game already has a small version of this. `src/game/campaign/workshop.ts` knows three upgrade parts, four rarities, printed odds and a guaranteed better draw after four boxes. Old saves have to keep working when it grows.
