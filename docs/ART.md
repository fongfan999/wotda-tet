# How Vietnam is drawn here

Everything in the game is drawn by code, one file per place in `src/lands/`. People in Hanoi should say "that is exactly it", people in Oslo should want
to book a flight, and everybody should smile once per place. `DESIGN.md` has the story. This is how the pictures work, and how to add or change one.

What makes a place good:

1. A deep sky, dark at the top, brightest at the horizon behind the bike. Never a flat cream one.
2. ONE hero, big (3.3 to 3.8 picture metres high, two thirds of the sky), in the right half, clear of the load. You know the place from it in half a second.
3. Far things in flat colour without any outline. Black line only on what one could touch: roadside, near side, people.
4. Light from the left all day (we look west, the sun is always in the south). Every big shape has a lit part (about 60%) and a shade part on the
   right, with an S-shaped edge between them, never a straight one.
5. A second complete picture below the road.
6. Tiny people (10 to 14 px) on or beside the hero. They are what makes it huge.

`facts/<place>.md` holds what was looked up: how the hero is really built, what stands on signs, what lives there, and mistakes to avoid. Local people play this.

## The page

    phone  402 x 714: road at y 507, horizon at y 424, 49 px per road metre, 5 picture metres across, 5.3 above the horizon, 4.2 road metres below the road
    wide  1280 x 720: road at y 547, horizon at y 373, 102 px per road metre, 15 picture metres across, 4.4 above the horizon, 1.7 road metres below the road

The bike stands at 0.36 of the width on a phone and 0.32 on a computer; its load reaches 3 to 3.5 road metres up. Two scales are at work:
**roadside things (depth 0.86 and up) are measured in road centimetres against the bike** (a person is 165). **Everything further off is a picture
behind it, in picture centimetres**: 100 of them are about 80 px on either screen. Never mix them up: a mountain is 350 high, not 35,000.

A phone shows only 5 picture metres of the far country at a time, a computer 15. So: the hero near the middle of the picture (`dx` about 0.9, or `across`
about 0.17), companions further out at `dx` -6 to 7 which only computers see. Both must look composed, not cropped.

Keep the top left calm (phone: 18 to 300 px across, y 20 to 80; wide: 24 to 540, y 20 to 115): the name of the place stands there in big letters, under the clock.

## A place: `src/lands/<place>.ts`, exporting `land: Land`

`src/lands/land.ts` is the contract, with every field explained. `src/lands/karst.ts` is a good one to read first. `src/art/ink.ts` is the `Print` you draw
with, `src/art/nature.ts` has hills, trees, palms, cloud and banks, `src/art/people.ts` people. The short version:

- `cuts`: drawings, printed once and stamped many times. Origin on the ground, y DOWN, centimetres. `lay(l)` puts them along the road.
- `l.put(cut, at, depth, look)`: passes the middle of the page when you are `at` metres into the place. How fast it goes by is its `depth`:
  0.03 to 0.06 hero and far hills (they drift by 60 to 120 px in the whole place, so the hero stays in view nearly all the time), 0.1 to 0.35 middle distance,
  0.4 to 0.7 fields, houses, boats behind the road, 0.86 to 1 roadside, 1.3 to 2 near side on both screens, 2 to 3.4 near side on phones only.
  A thing W metres wide at depth d needs W/d metres of road to pass. A place is 26 to 100 m long; 50 of them last about 7 seconds.
- The foot of a thing stands at its depth on the plain: 0 is the horizon. A hero never stands ON the horizon like a cut-out: let its foot dissolve in
  haze (`wash` toward the haze colour) or stand behind a ridge, trees, houses or a bank of mist (`mirror` puts it upside down in water).
- `plain`: ground or water between horizon and road. `bank`: the strip under the tarmac, at least 25 cm. `near`: everything below, down to the foot of the page.
- `near.level: true` for water: it stays level while the road goes up and down. `near.mirror` 0.3 to 0.6 shows the far country upside down in it,
  `glitter` lays lamps, sun and moon on it as ladders of light.
- `plain.paint`, `bank.paint`, `near.paint` give you a `Field` to paint ground on by yourself, in perspective: salt pans running to one point, cobbles, furrows.
  Painted for every frame, so at most about 150 strokes, strokes of one colour in one path, and nothing random that changes from frame to frame.
- `l.live(at, depth, paint)`: painted anew for every frame, for fire, water, a turning lamp. The same thrift.
- `look.turns` + `every`: poses in turn (rowing, waving, chewing). `look.when: [from, to]`: only while it is so many metres past the middle; two cuts with
  touching ranges make somebody turn their head as you pass. `look.rides`: moves along with you (0.6 is overtaken slowly, 1.2 overtakes you). `moves`: float,
  drift, sway, spin, fly. `wakes`: lamps come on one after another as you ride up.
- `light`: `sky` stops from top to horizon, `haze` = the horizon colour, `tint` = multiplied over the whole country, `coat` = the same for the bike and people
  on the road, `dark` 0 to 1 (lamps shine from 0.3), `sun`, `moon`, `rain`, `fall` (leaves, petals), `cloud` (the climb out of the clouds at Hải Vân).
- `Print`: `block(colour, path)` for big flat shapes without line (hills, walls, towers), `fill` for small ones, `shape` = colour + black outline, `line`, `lines`,
  `wash` (gradient), `lens`, `glow`, `text`, `inside(path, () => …)` (clip), `at(x, y, () => …, turn, size)`, `faint`. Everything goes through it; never touch `p.g`.

Then add its number of metres and what waits there to `src/sim/road.ts`, the place itself to the way of those whose road goes there (`src/sim/homes.ts`), its name and lines to `src/text.ts`, and import it in `src/lands/index.ts`.

### Lines
Far (depth below about 0.12): no line at all, 2 flat colours, mixed toward the haze by distance. Middle: a thin line (1.2 to 1.6) in the place's own dark colour,
only where light meets shade, in cracks, doors, windows. Roadside, near side, people: black `C.black`, 2 to 2.6.

### Colour
Choose colours as they shall be seen. The page is multiplied by `tint`, so paint `unmix(seen, tint)` (from `ink.ts`); for tints close to white you can skip
that. What must be brighter than the tint (windows, lamps, fire, neon) needs a `Lamp` on it: a lamp is a hole in the night. The page paints brush rows over sky
and ground by itself.

### The near side
Nobody has ever looked there, so surprise them. On a computer it is only 173 px high, on a phone 207 px, showing 4.2 m. Main things at depth 1.55 to 1.95, so that both
screens see them; extra ones at 2.1 to 3.3 for phones. **Nothing may reach up over the road, it would hide a pothole**: at depth d a thing may be
(d - 1) x 170 - 20 cm high (d 1.6: 82, d 1.8: 116, d 1.95: 141). The lowest 60 px must not carry anything important: thumbs and messages live there.
No large bright red there, or people brake for it. `foot: true` things (up to 1.1 m high, depth 2) frame the page from below: at most every 6 to 10 m, never a wall.

### Life and jokes
Four to eight small human things per place that make people grin or feel something, all of them true to life: somebody asleep on a pile of melons, a
grandmother waving at the wrong bike, a child held up to see the goat. Look into `facts/<place>.md` under Life. **Everybody looks at the goat**: use
`when` to turn heads as you pass. One joke may be big, the rest are for those who look twice. Kind, never mocking people, accents, religion or poverty.
Something always moves: smoke, washing, a boat, a flock, a train. Slowly. Everybody on a motorbike wears a helmet.

**The hooded woman is hidden once in every place.** A running joke: the player has raced her since Saigon, and she is always already there. Tiny and unlikely
(behind a salt cone, on a ledge of a cliff, in the queue of boats), 14 to 30 px high, for people who look twice: `hooded(p)` from `src/art/hooded.ts`, made small
with `p.at(x, y, () => hooded(p), 0, 0.2)`.

### Signs
Real wording from the facts file, spelled with every accent, drawn with `p.text(words, x, y, size, colour)` (font Phudu; it has all Vietnamese letters).
No real brand names, no phone numbers that could be real, no maps of the country, no party emblems. The national flag only where people hang it for Tết: on
houses, straight and clean, never small, torn, funny or on the ground.

### Leave to others
Warning signs, kilometre stones, the road, potholes, sleeping policemen, animals that cross, the police, the sleeper coach, the woman in the sun hood and the
friends are drawn by `src/view/`. Leave the first and last 6 m of a place without anything that must be seen (clouds roll in there), and leave some quiet: messages
from Mum come in every place, below the road. Keep the roadside (depth 0.86 to 1) free of anything tall where people are met (`src/sim/meetings.ts` says where).

### Budget
At most about 26 cuts and 6 megapixels per place (`sharp: 0.5` quarters big soft things), and 60 things in view at once. Beauty first, but a cheap Android phone has to draw it.

## Looking at it

`pnpm dev`, open `?que=ha-noi&trip=24` or a hometown whose road goes there, then in the console of the browser
`game.pack(6); game.ride(game.fromOf('dragon') + 13)` puts you anywhere on the road with six gifts on.
Would you hang it on a wall? Do you know the place in half a second, at the size of a stamp, without the words? Is the bike clear? Is anything floating,
cropped, crooked by accident, too thin, too busy? The first version is never good enough. Most of these took six rounds.
