# Home for Tết · Về Quê Ăn Tết

[![CI](https://github.com/fongfan999/wotda-tet/actions/workflows/ci.yml/badge.svg)](https://github.com/fongfan999/wotda-tet/actions/workflows/ci.yml)

A browser game about going home for the Vietnamese New Year. It asks where you are from:
there are 63 provinces to choose from, and a road to each. Mum writes: just come home, don't
buy anything. You pile gifts on a motorbike in Saigon and ride along the coast, past Vũng Tàu,
Mũi Né, Vĩnh Hy and as far north as you have to, against a clock that counts to midnight. You
hop over potholes, meet the traffic police and a ninja, and hear at home what the family
thinks of whatever is left.

It is there to say one thing: sort out your work, and go home.

Everything is made by the code: the pictures are drawn on a canvas after the folk prints of
Đông Hồ, and the sounds and the music are synthesised. Only the voices of the family can be
recordings. There is no server and no tracking.
A [Wot Da Fong](https://wotdafong.dev/) project.

**[Play it](https://tet.wotda.app)** · [Chơi tiếng Việt](https://tet.wotda.app/vi/) · [Help make it](CONTRIBUTING.md)

<p align="center">
  <a href="https://tet.wotda.app"><img src="public/share.jpg" width="720" alt="Home for Tết: where is home? A motorbike with a tower of gifts and a goat on top rides along the sea at Vĩnh Hy at sunset, with 2 minutes and 20 seconds to midnight"></a>
</p>

<table>
  <tr>
    <td width="50%"><img src="docs/pictures/police.jpg" alt="In front of a red sand dune a young policewoman holds a ruler against the load on the motorbike: 3.44 metres. The captain salutes."></td>
    <td width="50%"><img src="docs/pictures/hai-van.jpg" alt="The motorbike climbs above the clouds behind friends and a family of goats, under a row of red envelopes. A train crosses a bridge below."></td>
  </tr>
  <tr>
    <td>Mũi Né. The limit is two metres.</td>
    <td>Hải Vân Pass, above the clouds.</td>
  </tr>
  <tr>
    <td><img src="docs/pictures/vinh-hy.jpg" alt="The motorbike rides along a turquoise bay at sunset. Behind it a road climbs a mountain of red boulders above the fishing boats."></td>
    <td><img src="docs/pictures/home.jpg" alt="Midnight at the house in the village: fireworks, the family in the yard, and the gifts in a row in front of them."></td>
  </tr>
  <tr>
    <td>Vĩnh Hy, on the coast road.</td>
    <td>Home.</td>
  </tr>
</table>

## Develop

You need [mise](https://mise.jdx.dev/getting-started.html), which fetches the right Node and pnpm:

```bash
mise trust && mise install
mise exec -- pnpm install
mise exec -- pnpm dev      # http://localhost:5188
```

If mise is active in your shell, leave out `mise exec --`. Without mise, Node 24 and pnpm 11 will do.

```bash
pnpm check     # types, build and tests: what GitHub runs on every pull request
pnpm test      # only the tests
pnpm build     # the finished game in dist/, which works from any folder on any static host
pnpm preview   # shows what is in dist/, http://localhost:5189
pnpm trips     # many trips at once, and how much gets home. QUE=can-tho for another hometown
```

[CONTRIBUTING.md](CONTRIBUTING.md) says how to jump to any moment of a trip, where things go
and how to send a change. [ARCHITECTURE.md](ARCHITECTURE.md) says how it all fits together,
[docs/DESIGN.md](docs/DESIGN.md) what the game is about and what it never does, and
[docs/ART.md](docs/ART.md) how to draw one more place.

### The voices

The family can speak: Mum, Dad, Gran, your sister and Tí, in the way people talk in the north,
the centre or the south. The recordings are made once, by a speech service, and are then plain
files. Without them the game hums, as it does now. To make them, put `GEMINI_API_KEY=…` or
`ELEVENLABS_API_KEY=…` into `.env`, which Git ignores, and have ffmpeg installed:

```bash
node scripts/voices.ts          # what there is to record. Costs nothing
node scripts/voices.ts cast     # everybody says one line, to listen to first
node scripts/voices.ts record   # everything that is missing
```

## Links

| Link | What it does |
| --- | --- |
| `/` | The game, in the language you chose last, or else in Vietnamese if your browser speaks it and in English if not. |
| `/vi/` | The game in Vietnamese, with a Vietnamese link preview. |
| `?que=can-tho` | The road to Cần Thơ. The names are in `src/sim/homes.ts`, without marks and with dashes. Without it the game asks once, and remembers. |
| `?pick` | Asks again where home is. |
| `?que=can-tho&trip=423` | Trip 423 to Cần Thơ. The same number and the same hometown have the same gifts, the same road and the same people for everyone. Without a number you get the trip of the day, and a number without a hometown goes to Hà Nội. |
| `?que=can-tho&trip=423&got=8` | A friend's challenge: they got 8 gifts home to Cần Thơ on trip 423. |

## Put it online

The game lives at https://tet.wotda.app, on Cloudflare. Only the owner's account can put it
there, and a merge on GitHub does not change what is online. Sign in once, with no more
rights than an upload needs:

```bash
pnpm exec wrangler login --scopes account:read user:read workers:write workers_scripts:write workers_routes:write zone:read
```

If your login opens more than one account, say which one in a file called `.env`, which Git
ignores: `CLOUDFLARE_ACCOUNT_ID=…`

Then this checks the types, builds the game and puts it up:

```bash
pnpm run deploy
```

A minute later, `node scripts/live.ts <folder for the pictures>` plays the site that is online,
on a phone and on a computer at once, and says what the pages contacted.

To put up your own copy, change `homepage` in `package.json` (link previews and the card
people share need the whole address), and `name` and `routes` in `wrangler.jsonc`. Or upload
`dist/` to any static host.

`public/_headers` keeps Cloudflare's visitor-counting script off the pages, because the game
promises that nothing leaves the player's device.

## License

[O'Saasy](https://osaasy.dev/): MIT-style, except you may not offer this software as a competing hosted or SaaS service. See [LICENSE](LICENSE).

The fonts, [Phudu](https://github.com/duongtrtype/DTPhudu) and
[Be Vietnam Pro](https://github.com/bettergui/BeVietnamPro), are under the SIL Open Font License,
and the physics engine, [Planck](https://github.com/piqnt/planck.js), is under the MIT License.
Their texts are in [public/licences.txt](public/licences.txt).
