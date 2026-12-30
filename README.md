# Home for Tết · Về Quê Ăn Tết

[![CI](https://github.com/fongfan999/wotda-tet/actions/workflows/ci.yml/badge.svg)](https://github.com/fongfan999/wotda-tet/actions/workflows/ci.yml)

A browser game about going home for the Vietnamese New Year. Mum writes: just come home,
don't buy anything. You pile gifts on a motorbike in Saigon, ride 1,700 km home through
sixteen places, meet the traffic police and a ninja, and hear at home what the family
thinks of whatever is left. Five days later they see you off, with more than you came with.

Everything is made by the code: the pictures are drawn on a canvas after the folk prints of
Đông Hồ, and the sounds and the music are synthesised. There is no server and no tracking.
A [Wot Da Fong](https://wotdafong.dev/) project.

**[Play it](https://tet.wotda.app)** · [Chơi tiếng Việt](https://tet.wotda.app/vi/) · [Help make it](CONTRIBUTING.md)

<p align="center">
  <a href="https://tet.wotda.app"><img src="public/share.jpg" width="720" alt="Home for Tết: a motorbike with a leaning tower of gifts and a goat on it crosses the Dragon Bridge in Đà Nẵng at night, and the dragon breathes fire"></a>
</p>

<table>
  <tr>
    <td width="50%"><img src="docs/pictures/police.jpg" alt="In front of a red sand dune a young policewoman holds a ruler against the load on the motorbike: 4.25 metres. The captain salutes."></td>
    <td width="50%"><img src="docs/pictures/hai-van.jpg" alt="The motorbike climbs above the clouds, behind a family of goats and somebody with even more on the back. A train crosses a bridge below."></td>
  </tr>
  <tr>
    <td>Mũi Né. The limit is two metres.</td>
    <td>Hải Vân Pass, above the clouds.</td>
  </tr>
  <tr>
    <td><img src="docs/pictures/ninh-binh.jpg" alt="Limestone towers stand in still water at sunrise. A woman rows a boat with her feet, with a kumquat tree in front of her."></td>
    <td><img src="docs/pictures/home.jpg" alt="Midnight at the house in the village: fireworks, the family in the yard, and the gifts in a row in front of them."></td>
  </tr>
  <tr>
    <td>Ninh Bình, the last morning of the year.</td>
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
pnpm trips     # many trips at once, and how much gets home
```

[CONTRIBUTING.md](CONTRIBUTING.md) says how to jump to any moment of a trip, where things go
and how to send a change. [ARCHITECTURE.md](ARCHITECTURE.md) says how it all fits together,
[docs/DESIGN.md](docs/DESIGN.md) what the game is about and what it never does, and
[docs/ART.md](docs/ART.md) how to draw one more place.

## Links

| Link | What it does |
| --- | --- |
| `/` | The game, in the language you chose last, or else in Vietnamese if your browser speaks it and in English if not. |
| `/vi/` | The game in Vietnamese, with a Vietnamese link preview. |
| `?trip=423` | Trip 423. The same number has the same gifts, the same road and the same people for everyone. Without it you get the trip of the day. |
| `?trip=423&got=8` | A friend's challenge: they got 8 gifts home on trip 423. |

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
