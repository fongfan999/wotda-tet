# Architecture

How Home for Tết is put together: the trip, what draws it, what speaks and sounds along the
way, and where each part lives. What the game is about is in [docs/DESIGN.md](docs/DESIGN.md),
and how to change something in [CONTRIBUTING.md](CONTRIBUTING.md).

## The big picture

```
 src/sim/                       src/main.ts                    what you see and hear
┌────────────────────┐         ┌──────────────────────┐        ┌──────────────────────────────┐
│ Trip               │  gas,   │ frame()              │ draw() │ View      the canvas         │
│   gifts  road      │◀─step()─│   once per picture   │───────▶│   lands/ cast/ art/ view/    │
│   meetings  clock  │  drop() │                      │        │ Ui        papers and buttons │
│   physics (planck) │         │ notice(event)        │ say()  │ Director  who speaks when    │
│                    │─events─▶│   what just happened │───────▶│ Sound     engine, air, tune  │
└────────────────────┘         └──────────────────────┘        └──────────────────────────────┘
 no drawing, no words           story.ts and text.ts have every word, in both languages
```

- **Only files.** `pnpm build` writes them to `dist/`, and Cloudflare hands them out. There is
  no server of our own, and nothing the player does leaves the browser.
- **Two pages, one game.** `index.html` and `vi/index.html` differ in their language and their
  link preview. Both run `src/boot.ts`, which finds out where home is and then loads `src/main.ts`.
- **Home comes first.** The road is laid out when `src/sim/road.ts` is first read, for the
  hometown that `settle()` has been told. So nothing may import it before that, and choosing
  another hometown opens the page anew. In a script, `import './que.ts'` comes first.
- **The trip knows nothing of pictures or words.** `src/sim/` is arithmetic and physics. So the
  tests, and the riders in `scripts/bots.ts`, get through a whole trip in seconds and without
  a browser.
- **The same number and the same hometown are the same trip**: the same gifts, the same road, the same people. All
  chance in it comes from `rng(seed)` (`src/sim/rng.ts`), and it moves in fixed steps of 1/120
  second, however fast the screen is. Without a number in the address, the date is the number.
- **Everything is drawn once and then only moved.** A drawing is printed onto a small canvas of
  its own shortly before it is needed, and stamped onto the page from then on.

## From the room to the card

| Part | What happens | Where |
| --- | --- | --- |
| Where is home? | A field of kilometre stones, one for each of 63 provinces. Asked once. | `where.ts`, `boot.ts` |
| The room | Night in a rented room in Saigon. Mum writes, three years in a row. Only for whoever has never come home before. | `room()` in `main.ts`, `view/room.ts` |
| The pavement | Five gifts are on the bike already. A tap adds one more where it fits best (`goodSpot()` in `sim/spot.ts`), and whoever wants to can drag it somewhere else. Each is tied where it settles. | `start()`, `drop()`, `go()` in `main.ts`, `Trip.drop()` |
| The road | From 292 metres (the Mekong Delta) to 1,186 (the northern mountains), which stand for the real kilometres. Hold to ride, let go to roll out, flick or press the round button to hop. A clock counts to midnight. | `Trip.step()`, `script()` in `main.ts` for what there is to read and where |
| Home | A scene with a script: the reveal, the counting, the question, midnight, the photograph. | `home()` in `main.ts`, `homecoming()` in `home.ts` |
| How many Tếts? | Somebody asks how old the one is who waits for you, and counts. What you answer is not kept. | `tets.ts`, `count.ts` |
| The card | The picture people send each other, with a name you have earned on the road. | `card.ts`, `Ui.finish()` |
| The fifth morning | They see you off, behind the button "Next Tết". Then the pavement again. | `leave()` in `main.ts`, `goodbye()` in `home.ts`, `view/leaving.ts` |

The scenes at home are written like a play. `homecoming()` and `goodbye()` get a `Stagehand`
who can `wait`, `say`, show a `caption`, `ask` and so on, and they never touch a timer or a
button themselves. A tap ends whatever is being waited for.

## The life of a frame

`frame()` in `src/main.ts` runs once for every picture the screen shows:

1. **Timers** move on. They belong to the game, not to the browser, so they stand still while nobody is looking.
2. **The trip** takes as many steps of 1/120 second as fit into the time that has passed.
3. **`trip.drain()`** hands over what has happened in them, and `notice()` tells the picture, the sound and the words.
4. **The plan**: whatever is to be said at this metre of the road is handed to the director.
5. **The director** decides who may speak now.
6. **The sound** hears how fast you ride, where you are and how loud the tune may be.
7. **`view.draw()`** paints the picture, between the last two steps, so that it also runs smoothly on a screen with 144 pictures a second.
8. **Whatever time is left** goes into what will be needed soon: papers are printed and sounds are made ready, for a few milliseconds at a time.

If a phone cannot show 25 pictures a second, `pace()` makes the picture coarser.

## The life of a pothole

What happens when you ride too fast over a hole:

1. **It was always there.** `buildRoad(seed, years)` in `src/sim/road.ts` has laid the road out before you
   set off, and `src/scene.ts` has put a sign in front of the hole, far enough away to let go in time.
2. **The physics shake the load.** Every gift hangs on a cord of its own (`src/sim/feel.ts` has the
   numbers). A cord that is pulled a little lets the gift creep into a new place. One that is
   pulled too far lets go, and the trip writes down `{ kind: 'lost', id: 'fridge', … }`.
3. **Everybody hears of it.** `notice()` passes it on: the picture shows the name of the gift struck
   through, the page shakes, and the first time it says how to do better: let go before bumps. When
   the gift hits the road there is a noise, and the word for it.
4. **Somebody brings it back.** Twice on the way they catch up with you by themselves. After that
   only if you stop and wait (`helper`, `returned`).
5. **At home Mum counts** what is left, and `trip.lostIn` knows in which place each thing fell.

## The clock

`trip.left` is how many seconds the year still has. `budgetOf(road, years)` gives a trip as many
as somebody needs who rides well, and a little less for every year you have come home. A whole
row of red envelopes caught is worth a second. The clock never ends a trip: whoever
is late hears the fireworks on the road and finds the family still up, and `homecoming()` has
other lines for them. It is always night until you are home.

## How a picture is made

[docs/ART.md](docs/ART.md) is the guide to drawing. This is what happens to a drawing:

- **`Print`** (`src/art/ink.ts`) prints like Đông Hồ folk prints: flat colours, each from its own
  block and a hair out of place, then the black line on top, on paper with a grain.
- **A cut** (`Cut` in `src/lands/land.ts`) is one drawing in centimetres: how wide, how high, and a
  `draw(p)`. A place is a set of cuts and a `lay()` that says which one stands where. People
  (`src/cast/`) are cuts, too.
- **`LandPrints`** (`src/view/prints.ts`) prints the cuts of the place you are in and of the next two,
  a few milliseconds per frame, and throws away those behind you. Phones have little room for
  pictures.
- **`Landscape`** (`src/view/landscape.ts`) places them. Depth 0 is the horizon, 1 is the road, and 2
  is the foot of the page. What is far off moves slowly, what is near moves fast. It mixes the
  light of two places at their border and hides the border in clouds.
- **`View.paint()`** (`src/view.ts`) puts one picture together: sky and country, what lies below the
  road, the road, night, people and bike, rain and leaves, words. Night is one more block,
  printed over the country, with holes cut in it for the lights.

## Words

- **`src/text.ts`** has the words of the page, once in English and once in Vietnamese: buttons, places,
  gifts, the card. **`src/story.ts`** has what people say, always as a pair: `l('vi', 'en')`.
- **`src/director.ts`** sees to it that there is only one thing at a time to read. Whoever wants to
  speak hands in a cue: how long it takes to read, and how long it is worth waiting for. The
  name of a place comes before a person, and a person before a message. What has waited too long is
  never said.
- **`src/ui.ts`** hangs the papers and buttons on top of the canvas. They are ordinary HTML, so they
  can be read aloud and used with a keyboard.

- **`src/kin.ts`** makes the family talk like the place you are from: `ways('bắc', 'nam', 'trung')` has
  the line for each part of the country, and Mum is "mẹ" in the north and "má" in the Mekong Delta.

## Sound

`src/sound.ts` makes the engine, the animals and everything that falls.
`src/sound/airs.ts` is what each place sounds like by itself. `src/sound/music.ts` is a
small band that knows one tune, five notes to an octave. The number of the trip decides how
they ornament it. On the road they never get to its last note: you hear that one at home.
After dinner a đàn bầu plays a lullaby.

`src/sound/voices.ts` lets the family speak. It is the one thing that can be a recording: an MP3
for each line in `public/voices/<bac|trung|nam>/`, named after who says it and the words. So a line
that has been rewritten has no recording any more, and is hummed until there is a new one.
`src/sound/voices.json` lists what there is and how long it lasts. It is empty as long as nobody has run
`node scripts/voices.ts record`. A letter stays on the page at least as long as it is read out.

## What comes when

The first picture needs the code, Saigon and the letters. `arrive()` (`src/arrive.ts`) then fetches
every other place and everybody you will meet, each in a file of its own and in the order of
the road. If the connection drops, it asks again. A place that is late is mist until it is there.

## What is remembered

One entry in the browser's `localStorage`, `home-for-tet`: your hometown, your language, whether the sound is off, how
often you have come home and with how much at best, the places where you have stopped, what
has happened to you once and need not be explained again, and a ride you have put down on the way. That ride can be taken up again for a day. It is thrown away
if `ROAD` in `src/main.ts` has changed since, because then something stands somewhere else on the road.

## Tests

`pnpm test` runs them side by side, one file each, without a browser:

| File | What it looks after |
| --- | --- |
| `trip.test.ts` | gifts, road and signs; the same number plays out the same way twice; the bike never tips over or gets stuck; what you lose comes back if you stop |
| `home.test.ts` | careful riders get home before midnight, with some of the load |
| `people.test.ts` | those who stop everywhere, tap instead of holding, hurry or dawdle |
| `care.test.ts` | nothing hangs in the air, and nobody is ever run over |
| `pause.test.ts` | a ride that is put down goes on as it was |
| `hometown.test.ts` | there is a road to every one of the 63 hometowns, in order, with all that has to be on it |
| `share.test.ts` | the count of the Tếts and the appointment for the calendar |
| `text.test.ts` | every word is there in both languages, and short enough |

Computers differ in the last digit of a sine, and a long ride makes more of it. So a test must
not lean on one exact number, only on what is always true.

What only a browser can tell is tested by the tools below, with `pnpm dev` running. They need
Chrome, and run it with a clock of their own (`scripts/studio.ts`), so that nothing depends on
how fast your computer is.

## Tools

| Command | What it does |
| --- | --- |
| `pnpm trips` | Many riders, careless to careful, how much each of them gets home, and whether before midnight. `QUE=can-tho` for another hometown, `YEARS=5` for somebody who has come home five times. |
| `node scripts/hands.ts` | What hands really do: two thumbs, slow presses, a palm on the edge, a phone set to large text. |
| `node scripts/playthrough.ts` | Five whole trips: keyboard, touch, no gifts, somebody who hops, and midnight on the road. |
| `node scripts/monkey.ts` | Two monkeys press everything, turn the phone, and then have to get home. |
| `node scripts/stubborn.ts held` | People who never let go. With `taps`, people who only ever tap. |
| `node scripts/where.ts 1 6` | Everything a careful rider loses on trips 1 to 6, and where. |
| `node scripts/find.ts 662 1 8 6,8` | Which of the trips 1 to 8 make a good picture at metre 662, with 6 gifts or with 8. |
| `node scripts/listen.ts 7 trip.wav` | Records a whole trip, from the room to the last note. |
| `node scripts/voices.ts` | Lists what the family says, and records it. See the README. |
| `node scripts/pictures.ts` | Makes the icons, the link previews and the covers. |
| `node scripts/film.ts` | Films the trailers and takes the press pictures. It needs ffmpeg. `DRAFT=1` makes a quick rough version. |
| `node scripts/live.ts <folder>` | Plays the site that is online, and says what the pages contacted. |

The icons and link previews go to `public/`. Covers, trailers and press pictures go to
`launch/`, a folder of your own that Git ignores. Don't change the game while it is being
filmed, or the page reloads.

## Where things are

| Files | What |
| --- | --- |
| `src/sim/` | The trip itself: gifts, road, whom you meet, physics, clock. |
| `src/sim/feel.ts` | How hard it is. |
| `src/sim/homes.ts` | The 63 hometowns: how far, which way, how people talk there, and what blooms. |
| `src/lands/` | The twenty-six places and the yard on the last morning, one file each. |
| `src/cast/` | Everybody you meet, the family, the calendar and the room. |
| `src/art/` | Ink and paper, gifts, the goat, the bike, signs, and what grows everywhere. |
| `src/view.ts`, `src/view/` | The camera, the load, the road, the light, the weather, the crowd and the yard. |
| `src/story.ts`, `src/text.ts` | Every word, in both languages. |
| `src/director.ts` | Who may speak when. |
| `src/home.ts` | The two scenes at home: the evening you arrive and the morning you leave. |
| `src/where.ts`, `src/tets.ts` | The two questions: where is home, and how old is the one who waits for you? |
| `src/ui.ts`, `src/page.ts`, `src/style.css`, `src/papers.ts`, `src/card.ts` | The papers and buttons on top of the picture, and the card. |
| `src/sound.ts`, `src/sound/` | Everything you hear. |
| `src/dev.ts` | `game` in the console, only while developing. |
| `scripts/`, `tests/` | The tools and the tests above. |
| `docs/facts/` | How each place really is: what the drawings were made from. |
| `public/` | Icons, link previews, licences of the fonts, and the headers for Cloudflare. |
