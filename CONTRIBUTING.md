# Contributing

Thanks for wanting to help with the way home. A truer detail about a place, a better line, a
bug on your phone, a sound, a joke: all welcome. For something big (one more place, somebody
new on the road, how hard it is), open an issue first, so we can agree on the shape of it
before you build it. English or Vietnamese, whichever you prefer.

[docs/DESIGN.md](docs/DESIGN.md) says what the game is about, scene by scene. Read it first,
it is short. [ARCHITECTURE.md](ARCHITECTURE.md) explains how the pieces fit together.

## Set up

You need [mise](https://mise.jdx.dev/getting-started.html), which fetches the right Node and pnpm (`mise.toml`):

```bash
mise trust && mise install
mise exec -- pnpm install
mise exec -- pnpm dev      # http://localhost:5188
```

If mise is active in your shell, leave out `mise exec --`, as the rest of this page does.
Without mise, Node 24 and pnpm 11 will do. That is all: no keys, no accounts, no server.

For a real phone in the same Wi-Fi, start it with `pnpm dev --host` and open the "Network"
address it prints. Two things need https and are missing there: the phone's own sheet for
sharing (you get a button that copies the link) and keeping the screen awake at home.

## Jump to any moment

Nobody wants to ride all the way home to look at one tree. While you develop, `game` is there in the
browser's console:

```js
game.start(24)   // trip number 24, on the pavement in Saigon
game.pack(6)     // ties on six gifts, as somebody careful would
game.ride(game.fromOf('dragon') + 13)   // rides there and lets go: the Dragon Bridge. Hold Space to ride on
game.ride(9999)  // all the way home
```

`game.fromOf('dragon')` is the metre at which a place begins, and `Infinity` if this road does not
go there. Which way it goes depends on where home is, so open the page with a hometown whose road
has the place: `http://localhost:5188/?que=ha-noi&trip=24`. `?pick` asks for the hometown again.

| Place | `game.fromOf(…)` | On the way to |
| --- | --- | --- |
| Saigon | `city` | everybody's home |
| Đồng Nai, Vũng Tàu | `rubber`, `vungtau` | every home but the Mekong Delta |
| Mũi Né, Phan Rang, Vĩnh Hy, Nha Trang | `dunes`, `cham`, `vinhhy`, `bay` | the coast from Bình Thuận on, and the highlands |
| Phú Yên, Eo Gió, An Nhơn, Lý Sơn | `cape`, `eogio`, `mai`, `lyson` | the coast from Phú Yên on |
| Hội An, Đà Nẵng, Hải Vân Pass, Huế | `lantern`, `dragon`, `pass`, `river` | the coast from Quảng Nam on |
| Phong Nha, Sơn Đoòng, Đèo Ngang | `caves`, `doong`, `ngang` | Quảng Bình and everything north of it |
| Sông Lam, Ninh Bình | `lam`, `karst` | Nghệ An and the Red River Delta |
| Hạ Long | `halong` | `quang-ninh` |
| Rice terraces | `terraces` | the northern mountains, such as `lao-cai` |
| Highlands | `highland` | `lam-dong`, `dak-lak`, `gia-lai`, `kon-tum`, `dak-nong` |
| Mekong, floating market | `mekong`, `market` | the Mekong Delta, such as `can-tho` |
| The village | `village` | everybody's home |

Each is drawn in the file of the same name in `src/lands/`.

When you save a file the page reloads, and the trip goes on where it was. To meet the game as
somebody who has never been here, run `localStorage.removeItem('home-for-tet')` and reload.

## Before you open a pull request

```bash
pnpm check     # types, build and tests: what GitHub runs on every pull request
```

If you have changed what moves, what is pressed or what is read, let these play it too. They
open the real game in a Chrome of their own, so leave `pnpm dev` running beside them:

```bash
node scripts/hands.ts         # what hands really do: two thumbs, slow presses, a palm in the way
node scripts/playthrough.ts   # five whole trips, with pictures of them in playthrough/
node scripts/monkey.ts        # two monkeys press everything for a while, then have to get home
```

They end with an error if anything goes wrong. They look for Chrome where your system keeps
it. If yours is somewhere else, put `CHROME=/path/to/chrome` in front, and `PORT=5200` if the
game runs on another port.

- **Look at it**, in a window the shape of a phone and in a wide one, in both languages. Put a
  picture or a short film in the pull request.
- **A change to `src/sim/`**: run `pnpm trips` before and after, and put both tables in the
  pull request. They say how much gets home, and whether before midnight. Also with
  `QUE=can-tho` in front: that road is the shortest.
- **A change to what a trip does** gets a test in `tests/`.

## Where things go

| You want to… | Do this |
| --- | --- |
| change some words | `src/text.ts` has the title, the buttons, the names of places and gifts, what Mum says about each, and the card. `src/story.ts` has what people say on the road and at home, and every message. What the family says comes in up to three ways: `ways('bắc', 'nam', 'trung')`. Change both languages: the tests fail when one is missing, or when the line under the name of a place is longer than 62 characters. |
| put something right in a place | `src/lands/<place>.ts`, and say in `docs/facts/<place>.md` how it really is. |
| draw something new in a place | [docs/ART.md](docs/ART.md) says how: a cut, where it stands, and how much one place may cost. |
| put your hometown right | `src/sim/homes.ts` has how far it is, which way the road goes, how people talk and what blooms there. The tests ride to every one of them. |
| add a place | a file in `src/lands/` that exports `land: Land`, its line in `src/lands/index.ts`, its stretch of road and what waits there in `src/sim/road.ts`, the hometowns whose road goes there in `src/sim/homes.ts`, its name and two lines in `src/text.ts`, and its air in `src/sound/airs.ts`. Everything behind it moves, so open an issue first (see "Old links keep working" below). |
| add a gift | its size, weight and shape in `src/sim/gifts.ts`, its drawing in `src/art/gifts.ts`, its name, Mum's words and its place in `CARD_LINES` in `src/text.ts`, and where it is put down at home in `src/scene.ts`. The type check says what is still missing. It changes what every trip hands you, so open an issue first. |
| add somebody you meet | the scene, beat by beat and without words, in `src/sim/meetings.ts`, what they say in `src/story.ts`, who says it when in `meet()` in `src/main.ts`, their drawing in `src/cast/`, and where they stand in `src/view/company.ts`. |
| change what happens at home | `src/home.ts`. It reads like the script of a play. |
| change how hard it is | `src/sim/feel.ts`. Try other values without touching the file: `node scripts/trips.ts 8 '{"hold":16}'`. |
| change a sound | `src/sound/airs.ts` is what each place sounds like, `src/sound/music.ts` the tune, `src/sound.ts` the engine, the goat and everything that falls. `node scripts/listen.ts 7 trip.wav` records a whole trip. |
| change a button or a paper | `src/ui.ts` and `src/style.css`. |
| change the link previews and icons | `node scripts/pictures.ts` takes them in the game, with `pnpm dev` running. |

## House rules

- **Drawn and synthesised by the code only.** No picture files, and no new library without an
  issue first. The one exception is the voices of the family: `scripts/voices.ts` records them,
  and nobody's voice is used without their knowing.
- **Nothing leaves the player's device.** No server, no cookies, no counting of visitors. The
  About box promises it.
- **Old links keep working.** `?que=can-tho&trip=423&got=8` is a challenge somebody has sent to a friend,
  and it promises the same gifts and the same road. Whatever changes the gifts, their order,
  the road or who is on it changes every trip people have shared, so it needs a good reason.
  When something on the road has another place, `ROAD` in `src/main.ts` goes up by one.
- **Both languages, always.** Neither is a translation of the other: each line is written for
  whoever reads it.
- **Nobody is laughed at**, and nobody is ever run over. No bribes, no fines, no jokes about
  people, accents, provinces or beliefs. No maker's names.
- **The family never says that it misses you.** Every line is about a thing: the rubbish, a
  blanket, a chicken.
- **One thing at a time to read.** Whatever speaks on the road goes through `src/director.ts`.
- **Every frame counts, on an old phone too.** A drawing is printed once and after that only
  moved. What has to be painted anew for every frame stays small.

## Good places to start

Things only a person can tell:

- Play it on your own phone, with the sound on. Which phone is it, what stutters, what is hard to read or to press?
- Read the Vietnamese aloud. Does everybody talk like somebody from there, and like somebody of their age?
- Pick your own hometown and ride there. What would nobody from there ever draw or say like that? The
  places that need it most: the rice terraces, the highlands, the Mekong Delta and Nghệ An.
- Listen to a whole trip. Where is the tune too much, and where is it missing?

Small things we know about:

- The picture stops for a moment when the scene at home begins.
- While you ride there is no way to start the trip again, only once you are home or come back to it later.
- On a narrow phone, what a stranger says can cover a part of the ring that says "Let go!".
- "The limit is two, sir." hangs in front of the load it is about.
- The helmet that the captain throws flies behind his own words.
- When the bike tips up, you can see where the light of its headlamp ends.

## Pull requests

Keep a pull request to one change, and say what it does and why. GitHub runs `pnpm check` on
it. A maintainer merges it. Merging does not change [tet.wotda.app](https://tet.wotda.app):
the owner puts a new version up by hand.

By contributing you agree your work is shared under the project's [license](LICENSE)
(O'Saasy: MIT-style, without the right to sell it as a competing hosted service).
