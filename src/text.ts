import { SOUTH, ways } from './kin.ts'
import type { GiftId } from './sim/gifts.ts'
import type { PlaceId } from './sim/road.ts'
import { HOME } from './sim/route.ts'
import type { Hand } from './story.ts'

export type Lang = 'en' | 'vi'

/** Something short and true about a place, one for the first time and one for the next. Most people ride once, so the better one comes first. */
export type Captions = Record<PlaceId, readonly [string, string]>

interface Words {
  title: string
  /** Under the title: how long until Tết, and what that is. */
  days(days: number | undefined): string
  dared(n: number): string
  /** What Mum writes to somebody who has been home before. */
  ask(days: number | undefined): string
  mumAt: string
  drop: { touch: string; mouse: string }
  place: { touch: string; mouse: string }
  /** Said once, to somebody who has just lost something for the first time, and once to somebody who has never stopped anywhere. */
  ease: { touch: string; mouse: string }
  stop: { touch: string; mouse: string }
  /** And once a trip, until you have done it, when nobody else is going to bring what you have lost. */
  lost: { touch: string; mouse: string }
  more(n: number): string
  add: string
  ride: string
  hold: { touch: string; mouse: string }
  release: string
  /** The button under the left thumb, and what is shouted when it is time for it. */
  hop: string
  jump: { touch: string; mouse: string }
  onward: { touch: string; mouse: string }
  beep: string
  kilos(n: number): string
  /** As long as you have them all, and once something is missing. */
  gifts(n: number, of?: number): string
  /** The one to beat, if there is one, on the line at the top. */
  friend(n: number): string
  km(n: number): string
  /** Under the clock that counts down, and once there is nothing left to count. */
  until: string
  over: string
  /** Where the road begins. */
  from: string
  places: Record<PlaceId, string>
  lines: Captions
  home: { name: string; line: string }
  /** Who is writing. There is one phone in the house, and he signs. */
  writes: Record<Hand, string>
  /** Pages of the block calendar, by day of the last month, with what Mum has written on them. The 30th is the first of the new year. */
  page(day: number): { band: string; note: string }
  /** Which New Year it was, on the photograph. */
  year(now: Date): string
  /** And on the morning you leave: how long it is until the next one. */
  only(days: number): { band: string; when: string }
  result(packed: number, home: number): string
  /** On the card, big: where you have come home to. And under your new name what you have done. */
  homeTo: string
  did(packed: number, home: number, envelopes: number): string
  /** On the card, if a proper load has got home and nothing is missing. */
  seal: readonly string[]
  /** While Mum is counting: so many of these, and how many your friend got home. */
  of(packed: number, friend?: number): string
  /** What a friend gets to read. With a link in it they can have the same trip. */
  shareText(packed: number, home: number, link: boolean): string
  send: string
  save: string
  /** For where a page may not save files itself. */
  keep: { touch: string; mouse: string }
  copy: string
  copied: string
  next: string
  again: string
  /** After a friend's trip to where your friend is from. */
  mine: string
  /** Somewhere else: your mother's village, or where you have married. */
  other: string
  /** On the picture you find when you come back to a ride. */
  afresh: string
  text: { button: string; words: string }
  /** After dinner: how old is the one who waits for you, and how many times will you still sit here together? */
  count: {
    link: string; ask: string; age: string; less: string; more: string; go: string; gone: string; skip: string; secret: string
    once: string; left: string; days(n: number): string; honest: string; few: string; fewer: string
    incense: string; light: string; home: string
    after: string; back: string; calendar: string; share: string
    /** What goes with the picture, what stands on it, and what the calendar says. */
    shared(n: number): string; picture: [string, string, string]; event: string; tickets: string
  }
  best(n: number): string
  /** After a dare: how the two of you did. */
  against(friend: number, home: number): string
  /** Under the postmarks you have got, and for whoever has hardly any yet. */
  seen(n: number, of: number): string
  look: string
  sound: { on: string; off: string }
  /** For whoever listens to this page instead of looking at it. */
  told: { stage: string; hold: string; release: string; hop: string; next(name: string, weight: string): string; tied: string; fell(name: string): string }
  language: string
  about: string
  close: string
  by: string
  licences: string
  aboutText: string[]
  names: Record<GiftId, string>
  /** What Mum says. */
  mum: {
    hello: string
    late: string
    many: string
    some: string
    few: string
    none: string
    noGoat: string
    itWalked: string
    last: string
    about: Record<GiftId, string>
  }
}

const en: Words = {
  title: 'Home for Tết',
  days: (n) => (n === undefined ? 'Tết is New Year in Vietnam. Everybody goes home.' : !n ? 'It’s Tết, the Vietnamese New Year. Everybody is home.' : n === 1 ? 'Tomorrow is Tết, the Vietnamese New Year. Everybody goes home.' : `${n} days to Tết, the Vietnamese New Year. Everybody goes home.`),
  dared: (n) => `Your friend got ${n || 'none'} of these home to ${HOME.name.replaceAll(' ', '\u00a0')}. Your\u00a0turn.`,
  ask: (n) => (n === undefined ? 'There are still rice cakes left. Come back.' : n > 30 ? 'You’re not coming on that motorbike again, are you?' : n > 7 ? 'Your father has painted the gate.' : n > 1 ? 'I’ve bought the leaves for the rice cakes.' : 'Your father keeps looking at the gate.'),
  mumAt: 'Mum · 05:58',
  drop: { touch: 'Tap to pile on one more', mouse: 'Click or press\u00a0Space to pile on one more' },
  place: { touch: 'Drag it to put it somewhere else', mouse: 'Drag it to put it somewhere else' },
  ease: { touch: 'Hop over it, or let go before it', mouse: 'Hop over it, or let go before it' },
  stop: { touch: 'Let go to stop and look', mouse: 'Let go to stop and look' },
  lost: { touch: 'Stop, and somebody brings it back', mouse: 'Stop, and somebody brings it back' },
  more: (n) => (n === 1 ? 'Last one' : `${n - 1} more`),
  add: 'One more',
  ride: 'Ride home',
  hold: { touch: 'Hold', mouse: 'Hold the mouse or Space' },
  release: 'Let go!',
  hop: 'Hop',
  jump: { touch: 'Hop!', mouse: 'Hop! Press ↑' },
  onward: { touch: 'Hold to ride on', mouse: 'Hold the mouse or Space to ride on' },
  beep: 'Beep',
  kilos: (n) => `${n} kg`,
  gifts: (n, of = n) => (n < of ? `${n} of ${of} gifts` : n === 1 ? '1 gift' : `${n} gifts`),
  friend: (n) => `friend ${n}`,
  km: (n) => `${n.toLocaleString('en-GB')} km`,
  until: 'to midnight',
  over: 'Happy New Year',
  from: 'Saigon',
  places: { city: 'Saigon', rubber: 'Đồng Nai', vungtau: 'Vũng Tàu', vinhhy: 'Vĩnh Hy', eogio: 'Quy Nhơn', lyson: 'Lý Sơn', lam: 'Sông Lam', halong: 'Hạ Long', terraces: 'Up north', highland: 'Tây Nguyên', mekong: 'Sa Đéc', market: 'Cái Răng', dunes: 'Mũi Né', cham: 'Phan Rang', bay: 'Nha Trang', cape: 'Phú Yên', mai: 'An Nhơn', lantern: 'Hội An', dragon: 'Đà Nẵng', pass: 'Hải Vân Pass', river: 'Huế', caves: 'Phong Nha', doong: 'Sơn Đoòng', ngang: 'Ngang Pass', karst: 'Ninh Bình', village: 'Nearly home' },
  lines: {
    city: ['Everyone left early to beat the traffic. This is the traffic.', 'The flower boats have come up from the Mekong.'],
    rubber: ['The South has no autumn. Nobody told the rubber trees.', 'The rubber trees turn red just before Tết.'],
    vungtau: ['The sea, at last. The goat has questions.', 'He stands on that hill with his arms open, all year round.'],
    vinhhy: ['The road got jealous of the sea and moved in with it.', 'Grapes on one side, coral on the other.'],
    eogio: ['The wind lives here. It has met your luggage.', 'Every fishing boat on this beach is round.'],
    lyson: ['An island volcano that grows garlic.', 'White sand, black rock, and garlic drying in between.'],
    lam: ['People here say little and send everything home.', 'The song about this river makes grown men look away.'],
    halong: ['Two thousand islands, and somebody lives on that one.', 'A dragon landed here. The islands are what she spat out.'],
    terraces: ['Somebody dug these stairs by hand, and then grew lunch on them.', 'Peach blossom, smoke, and one more bend.'],
    highland: ['The snow on these hills is coffee, in bloom.', 'Red earth. It will be on your trousers until March.'],
    mekong: ['The flowers stand on stilts. They are watered by boat.', 'Every pot here has a bus to catch.'],
    market: ['Whatever hangs on the pole is what the boat sells.', 'Breakfast comes to you, if you hold on to its boat.'],
    dunes: ['These dunes had another shape this morning.', 'Red sand, blue boats, and no shade at all.'],
    cham: ['700 years old, still in use. Also: sheep.', 'Nobody is sure what holds the bricks together.'],
    bay: ['That mountain is a woman asleep.', 'Even the fishing boats come home for New Year.'],
    cape: ['All those plates, and nobody has washed up.', 'The mainland’s first sunrise. The neighbours disagree.'],
    mai: ['Mai blossom. The big one costs more than your bike.', 'Yellow mai rides north for Tết. Pink peach rides south.'],
    lantern: ['The river keeps a copy of every lantern.', 'Light a candle, make a wish. The river takes it from there.'],
    dragon: ['The bridge is a dragon. It breathes fire.', 'Bring a raincoat. The dragon also spits water.'],
    pass: ['The name means sea and clouds. Today you get both.', 'Summer behind you, winter ahead.'],
    river: ['Incense sticks, open like flowers, waiting for the sun.', 'The old capital. It is raining, if you look closely.'],
    caves: ['Here a river comes out of a mountain. We go in.', 'The river goes in on one side and thinks it over.'],
    doong: ['The biggest cave on Earth. It has its own weather.', 'A forest, a river, and clouds. Indoors.'],
    ngang: ['Long ago, a poet got homesick on this pass.', 'The poem is homework, until you leave home.'],
    karst: ['She rows with her feet, so her hands are free to wave.', 'From here on, everyone sounds like your mother.'],
    village: ['Nobody here uses your name.', 'No mountains, no sea. Only rice, rain, and Mum.'],
  },
  home: { name: 'Home', line: 'Somebody left the light on.' },
  writes: { mum: 'Mum', dad: 'Mum', ti: 'Your nephew Tí, on Mum’s phone', gran: 'Gran, on Mum’s phone', radio: 'Traffic police' },
  page: (d) => ({ band: d < 30 ? (d === 29 ? 'Day to Tết' : 'Days to Tết') : tetDay(0, new Date()).getUTCFullYear() === 2027 ? 'Year of the Goat' : 'Happy New Year', note: ({ 26: 'Buy leaves', 27: 'Wrap the cakes', 28: 'Share a pig', 29: 'Home!', 31: 'Mum’s side', 32: 'Old teachers', 33: 'Leftovers', 34: 'Off to Saigon' } as Record<number, string>)[d] ?? '' }),
  year: (now) => `Tết ${tetDay(0, now).getUTCFullYear()}`,
  only: (n) => ({ band: 'Only', when: n === 1 ? 'day to Tết' : 'days to Tết' }),
  seal: ['Not one', 'lost'],
  homeTo: `Home to ${HOME.name}`,
  did: (packed, home, envelopes) => [`${HOME.km.toLocaleString('en-GB')} km`, packed ? `${home}/${packed} gifts` : 'no gifts, one dog', ...(envelopes ? [`${envelopes} lucky envelopes`] : [])].join(' · '),
  of: (packed, friend) => `of ${packed} got home${friend === undefined ? '' : ` · your friend: ${friend}`}`,
  result: (packed, home) => {
    if (!packed) return 'You left Saigon with nothing but the dog.'
    if (packed === 1) return `1 gift left Saigon. ${home ? 'It got home.' : 'It didn’t get home.'}`
    return `${packed} gifts left Saigon. ${home < packed ? home || 'None' : packed === 2 ? 'Both' : `All ${home}`} got home.`
  },
  shareText: (packed, home, link) => {
    if (!packed) return `I rode ${HOME.km.toLocaleString('en-GB')} km home to ${HOME.name} for Tết with nothing but the dog.`
    if (!home) return `I left Saigon with ${packed === 1 ? '1 gift' : `${packed} gifts`} on my motorbike and got home for Tết with none.${link ? ' Your turn.' : ''}`
    const got = home < packed ? `${home} of ${packed} gifts` : packed === 1 ? 'my one gift' : packed === 2 ? 'both gifts' : `all ${packed} gifts`
    return `I got ${got} home to ${HOME.name} for Tết on ${packed === 1 ? 'a' : 'one'} motorbike.${link ? ' Same gifts, same road: your turn.' : ''}`
  },
  send: 'Send to a friend',
  save: 'Save picture',
  keep: { touch: 'Hold the picture to save it, or take a screenshot', mouse: 'Right-click the picture to save it' },
  copy: 'Copy link',
  copied: 'Copied',
  next: 'Next Tết',
  again: 'Ride again',
  mine: 'Ride to my hometown',
  other: 'Change hometown',
  afresh: 'Start again',
  text: { button: 'Text your mum', words: 'I’ve eaten, Mum.' },
  count: {
    link: 'Tếts left?', ask: 'The one who waits for you at home: how old are they this year?', age: 'Age', less: 'A year younger', more: 'A year older', go: 'Count the Tếts we have left',
    gone: 'They are no longer with us', skip: 'Skip', secret: 'The number stays on this screen. It is not saved or sent.',
    once: 'If you come home once a year, there are about', left: 'Tếts left',
    days: (n) => `Five days each time. ${n} days together.`, honest: 'Counted to the age of 85. May there be many more.',
    few: 'Let’s not count.', fewer: 'This is the Tết to be home for.',
    incense: 'Light a stick of incense. Tell them you’re home.', light: 'I’m home',
    home: 'At Tết, those who have gone come home too. Tonight everybody is here.',
    after: 'The work will still be there next year. Sort things out, and go home.', back: 'Back to the table', calendar: 'Put it in my calendar', share: 'Share this',
    shared: (n) => `I have about ${n} Tếts left at home. How many do you have?`, picture: ['I have about', 'Tếts left at home', 'And you?'],
    event: 'Home for Tết', tickets: 'Buy the ticket home for Tết',
  },
  best: (n) => `Best: ${n}`,
  against: (friend, home) => `Your friend got ${friend || 'none'} home. You got ${home || 'none'}.`,
  seen: (n, of) => `${n || 'None'} of ${of} places seen`,
  look: 'Let go of the gas to stop and look.',
  sound: { on: 'Turn sound on', off: 'Turn sound off' },
  told: {
    stage: `A loaded motorbike on the road from Saigon to a village in ${HOME.name}`,
    hold: 'Hold the screen or the space bar to ride. Let go to slow down.',
    release: 'Let go!',
    hop: 'Hop! Arrow up, or the button on the left.',
    next: (name, weight) => `Next: ${name}, ${weight}.`,
    tied: 'Tied on.',
    fell: (name) => `Fell off: ${name}.`,
  },
  language: 'Tiếng Việt',
  about: 'About',
  close: 'Close',
  by: 'Made by',
  licences: 'Fonts and open source',
  aboutText: [
    'Every year, in the days before Tết, millions of people in Vietnam leave the cities for home, many of them on motorbikes, with everything they can carry. Often that is a kumquat tree.',
    'The pictures are drawn after the folk prints of Đông Hồ, a village in Bắc Ninh: a few flat natural colours, then the black lines last. In December 2025 UNESCO listed the craft as in need of urgent safeguarding.',
    'On real roads a motorbike’s load may stand no higher than 2 metres from the ground. Send the fridge by truck. Wear a helmet and do up the strap. For the goat it is optional.',
    'Nothing you do here leaves your device. Your best trip is kept in this browser.',
  ],
  names: {
    banhchung: 'bánh chưng rice cakes', kumquat: 'kumquat tree', peach: 'mai blossom', fridge: 'fridge', washer: 'washing machine', tv: 'television', rice: 'sack of rice', soda: 'crate of soda',
    hens: 'two hens', goat: 'goat', fish: 'goldfish', melon: 'watermelon', speaker: 'karaoke speaker', stools: 'plastic stools', fan: 'electric fan', teddy: 'giant teddy',
    blanket: 'peacock blanket', cookies: 'tin of butter cookies', suitcase: 'suitcase', jug: 'water jug',
  },
  mum: {
    hello: 'There you are!',
    late: 'The first one in brings the year’s luck. We waited outside.',
    many: 'What did you do, buy the shop?',
    some: 'You shouldn’t have.',
    few: 'You’re too thin.',
    none: 'Nothing? … Good. You’re the present.',
    noGoat: 'Where is the goat?',
    itWalked: 'Oh. It walked.',
    last: 'You’re home. That’s enough.',
    about: {
      fridge: 'We have a fridge.',
      washer: 'I wash by hand. It’s cleaner.',
      tv: 'So big! Your father will never come to dinner again.',
      rice: 'You brought rice. To a rice farm.',
      hens: 'They’ll be friends with my other twelve.',
      goat: 'Why does it keep looking at our calendar?',
      fish: 'The Kitchen Gods left last week. On other fish.',
      melon: 'Did you knock on it first?',
      speaker: 'The neighbours will move out.',
      stools: 'Good. Your uncles are coming. All of them.',
      fan: HOME.tongue === 'nam' ? 'The old one still works.' : 'A fan? In this cold?',
      teddy: 'Who is this for? Are you seeing someone?',
      blanket: 'The peacock one! Now this is quality.',
      cookies: 'Perfect. I need something to keep my thread in.',
      suitcase: 'All laundry, isn’t it?',
      banhchung: SOUTH ? 'I made forty round ones. Now we have square ones, too.' : 'I made forty of these. Two more can’t hurt.',
      kumquat: 'Every kumquat still on it. That’s my child.',
      peach: SOUTH ? 'We have one in the yard. Now it has company.' : 'It’s cold up here. Will it still open?',
      soda: 'The children will be awake until March.',
      jug: 'We have a well.',
    },
  },
}

const vi: Words = {
  title: 'Về Quê Ăn Tết',
  days: (n) => (n === undefined ? 'Tết đến là ai cũng về nhà.' : !n ? 'Tết rồi. Ai cũng về nhà.' : n === 1 ? 'Mai là Tết rồi. Ai cũng về nhà.' : `Còn ${n} ngày nữa là Tết. Ai cũng về nhà.`),
  dared: (n) => (n ? `Có người chở được ${n}\u00a0món về ${HOME.name.replaceAll(' ', '\u00a0')} rồi. Tới\u00a0lượt\u00a0bạn!` : `Có người về ${HOME.name.replaceAll(' ', '\u00a0')} tay\u00a0không. Tới\u00a0lượt\u00a0bạn!`),
  ask: (n) => (n === undefined ? ways('Vẫn còn bánh chưng đấy. Lại về đi con.', 'Bánh tét còn nhiều lắm. Về nữa đi con.', 'Bánh còn nhiều lắm. Về nữa đi con.') : n > 30 ? 'Đã mua vé xe chưa con?' : n > 7 ? ways('Bố vừa sơn lại cổng.', 'Ba mới sơn lại cổng.', 'Bố mới sơn lại cổng.') : n > 1 ? ways('Mẹ mua lá dong rồi.', 'Má mua lá chuối rồi.', 'Mẹ mua lá gói bánh rồi.') : ways('Bố cứ nhìn ra cổng mãi.', 'Ba cứ ngó ra ngõ hoài.', 'Bố cứ nhìn ra ngõ hoài.')),
  mumAt: ways('Mẹ · 05:58'),
  drop: { touch: 'Chạm để chất thêm một món', mouse: 'Bấm chuột hoặc phím\u00a0cách để chất thêm' },
  place: { touch: 'Muốn đặt chỗ khác thì kéo', mouse: 'Muốn đặt chỗ khác thì kéo' },
  ease: { touch: 'Nhảy qua, hoặc nhả ga đi chậm lại', mouse: 'Nhảy qua, hoặc nhả ga đi chậm lại' },
  stop: { touch: 'Nhả ga để dừng lại ngắm', mouse: 'Nhả ga để dừng lại ngắm' },
  lost: { touch: 'Dừng lại đi, có người mang trả', mouse: 'Dừng lại đi, có người mang trả' },
  more: (n) => (n === 1 ? 'Món cuối cùng' : `Còn ${n - 1} món`),
  add: 'Chất thêm',
  ride: 'Về quê',
  // Not "thả tay": on a motorbike that is riding without hands.
  hold: { touch: 'Nhấn giữ', mouse: 'Giữ chuột hoặc phím cách' },
  release: 'Nhả ga!',
  hop: 'Nhảy',
  jump: { touch: 'Nhảy!', mouse: 'Nhảy! Phím ↑' },
  onward: { touch: 'Nhấn giữ để đi tiếp', mouse: 'Giữ chuột hoặc phím cách để đi tiếp' },
  beep: 'Bíp',
  kilos: (n) => `${String(n).replace('.', ',')} kg`,
  gifts: (n, of = n) => (n < of ? `${n}/${of} món` : `${n} món quà`),
  friend: (n) => `người ta ${n}`,
  km: (n) => `còn ${n.toLocaleString('vi-VN')} km`,
  until: 'đến Giao thừa',
  over: 'Sang năm mới rồi',
  from: 'Sài Gòn',
  places: { city: 'Sài Gòn', rubber: 'Đồng Nai', vungtau: 'Vũng Tàu', vinhhy: 'Vĩnh Hy', eogio: 'Quy Nhơn', lyson: 'Lý Sơn', lam: 'Sông Lam', halong: 'Hạ Long', terraces: 'Vùng cao', highland: 'Tây Nguyên', mekong: 'Sa Đéc', market: 'Cái Răng', dunes: 'Mũi Né', cham: 'Phan Rang', bay: 'Nha Trang', cape: 'Phú Yên', mai: 'An Nhơn', lantern: 'Hội An', dragon: 'Đà Nẵng', pass: 'Đèo Hải Vân', river: 'Huế', caves: 'Phong Nha', doong: 'Sơn Đoòng', ngang: 'Đèo Ngang', karst: 'Ninh Bình', village: 'Sắp về đến nhà' },
  lines: {
    city: ['Ai cũng đi sớm cho khỏi kẹt xe. Thế là kẹt xe từ sớm.', 'Ghe hoa miền Tây đã lên tới bến.'],
    rubber: ['Miền Nam làm gì có mùa thu. Cao su đâu có biết.', 'Cứ gần Tết, rừng cao su lại đỏ lá.'],
    vungtau: ['Biển kia rồi! Con dê hỏi cái gì mà to thế.', 'Tượng Chúa dang tay trên núi Nhỏ, ai về cũng đón.'],
    vinhhy: ['Đường ven biển đẹp nhất nước, mà ai cũng đang vội.', 'Một bên nho chín, một bên san hô.'],
    eogio: ['Gió ở đây có hộ khẩu. Giữ chặt đồ nhé.', 'Eo Gió: tóc bay một hướng, mũ bay một nẻo.'],
    lyson: ['Đảo núi lửa mà trồng được tỏi.', 'Cát trắng, đá đen, ở giữa là tỏi.'],
    lam: ['Người ở đây nói ít, mà cái gì cũng gửi về nhà.', 'Đi mô rồi cũng nhớ về, câu ấy của người ở đây.'],
    halong: ['Hai nghìn hòn đảo, hòn nào cũng có tên.', 'Rồng mẹ đáp xuống đây rồi ở lại luôn.'],
    terraces: ['Cầu thang này các cụ đào bằng tay, để trồng lúa.', 'Hoa đào, khói bếp, và thêm một khúc cua nữa.'],
    highland: ['Trắng đồi thế kia không phải tuyết. Hoa cà phê đấy.', 'Đất đỏ bám gấu quần, về đến Tết chưa sạch.'],
    mekong: ['Hoa Sa Đéc đứng trên giàn, tưới bằng xuồng.', 'Chậu nào ở đây cũng đang chờ xe đi ăn Tết.'],
    market: ['Ghe bán gì thì treo cái đó lên cây bẹo.', 'Hủ tiếu tự chèo tới tận nơi.'],
    dunes: ['Đồi cát bay. Sáng nay còn dáng khác.', 'Cát đỏ, biển xanh, nắng không chỗ trốn.'],
    cham: ['Tháp Chăm 700 tuổi, nay vẫn cúng lễ. Ngoài ra còn có cừu.', 'Nắng như rang, gió như phang, cừu vẫn ung dung.'],
    bay: ['Núi Cô Tiên nằm ngủ ngoài kia.', 'Tháp Bà lên đèn, ghe cá cũng về ăn Tết.'],
    cape: ['Gành Đá Đĩa: cả chồng đĩa mà chưa ai rửa.', 'Nắng đầu tiên trên đất liền. Khánh Hòa bảo: chưa chắc.'],
    mai: ['Mai vàng đứng dọc quốc lộ, chờ người rước về ăn Tết.', 'Ba tuần liền, quốc lộ chỉ bán một màu vàng.'],
    lantern: ['Nhà nào cũng lên đèn. Sông Hoài chép lại một bản.', 'Phố cổ lên đèn, hoa đăng trôi kín sông Hoài.'],
    dragon: ['Cầu Rồng đấy. Phun lửa thật.', 'Rồng khè lửa xong còn phun nước, nhớ mặc áo mưa.'],
    pass: ['Hải là biển, Vân là mây. Hôm nay đủ cả hai.', 'Bên này đèo còn nắng, bên kia đèo đã rét.'],
    river: ['Hương xòe như hoa, đứng chờ nắng lên.', 'Cố đô. Trời đang mưa đấy, nhìn kỹ mà xem.'],
    caves: ['Ở đây sông từ trong núi chảy ra. Còn mình thì đi vào.', 'Sông chui vào núi, mãi mới chịu ra.'],
    doong: ['Hang động lớn nhất thế giới. Có cả thời tiết riêng.', 'Có rừng, có sông, có mây. Có cả mái che.'],
    ngang: ['Bà Huyện Thanh Quan nhớ nhà ở chính chỗ này.', 'Ai qua đây cũng nhớ nhà, từ thời Bà Huyện Thanh Quan.'],
    karst: ['Bác lái đò chèo bằng chân, tay còn để vẫy.', 'Từ đây, ai nói cũng giống giọng mẹ.'],
    village: ['Về đây chẳng ai gọi tên mình.', 'Qua cổng làng là ngửi thấy mùi Tết.'],
  },
  home: { name: 'Nhà', line: 'Nhà vẫn để đèn.' },
  writes: { mum: ways('Mẹ'), dad: ways('Mẹ'), ti: ways('Tí, máy của bà ngoại'), gran: ways('Bà, máy của mẹ'), radio: 'Bộ đàm CSGT' },
  page: (d) => ({ band: d < 30 ? 'Tháng Chạp' : `Giêng ${yearName(new Date())}`, note: ({ 26: ways('mua lá dong', 'mua lá chuối', 'mua lá'), 27: 'gói bánh', 28: ways('đụng lợn', 'làm heo', 'làm heo'), 29: 'con về', 31: 'nhà ngoại', 32: 'thầy cô', 33: 'hóa vàng', 34: 'con đi' } as Record<number, string>)[d] ?? '' }),
  year: (now) => `Tết ${yearName(now)}`,
  only: () => ({ band: 'Chỉ còn', when: 'ngày nữa là Tết' }),
  seal: ['Đủ cả'],
  homeTo: `Về ${HOME.name} ăn Tết`,
  did: (packed, home, envelopes) => [`${HOME.km.toLocaleString('vi-VN')} km`, packed ? `${home}/${packed} món quà` : 'một con chó', ...(envelopes ? [`${envelopes} lì xì`] : [])].join(' · '),
  of: (packed, friend) => `trên ${packed} món về đến nhà${friend === undefined ? '' : ` · người ta: ${friend}`}`,
  result: (packed, home) => {
    if (!packed) return 'Rời Sài Gòn chỉ có mỗi con chó đi cùng.'
    if (packed === 1 && home) return 'Rời Sài Gòn 1 món, về đến nhà vẫn còn.'
    return `Rời Sài Gòn ${packed} món, về nhà ${home >= packed ? `đủ cả ${home}` : home ? `còn ${home}` : 'chẳng còn món nào'}.`
  },
  shareText: (packed, home, link) => {
    if (!packed) return `Chạy ${HOME.km.toLocaleString('vi-VN')} cây số về ${HOME.name} ăn Tết, trên xe chỉ có mỗi con chó.`
    const got = !home ? 'chẳng còn món nào' : packed === 1 ? 'vẫn còn' : home < packed ? `còn ${home}` : `đủ cả ${home}`
    return `Chở ${packed} món quà về ${HOME.name} ăn Tết, đến nhà ${got}.${link ? ' Đồ y chang, đường y chang: tới lượt bạn.' : ''}`
  },
  send: 'Khoe với bạn bè',
  save: 'Lưu ảnh',
  keep: { touch: 'Nhấn giữ ảnh để lưu, hoặc chụp màn hình', mouse: 'Bấm chuột phải vào ảnh để lưu' },
  copy: 'Sao chép liên kết',
  copied: 'Đã sao chép',
  next: 'Tết sau',
  again: 'Chở lại',
  mine: 'Về quê mình',
  other: 'Đổi quê',
  afresh: 'Đi lại từ đầu',
  text: { button: ways('Nhắn cho mẹ'), words: ways('Con ăn rồi mẹ ạ.', 'Con ăn rồi má.', 'Con ăn rồi mẹ.') },
  count: {
    link: 'Còn mấy cái Tết?', ask: ways('Người chờ bạn ở nhà năm nay bao nhiêu tuổi?', undefined, 'Người chờ bạn ở nhà năm ni bao nhiêu tuổi?'), age: 'Tuổi', less: 'Bớt một tuổi', more: 'Thêm một tuổi', go: 'Đếm xem còn mấy cái Tết',
    gone: 'Người ấy không còn nữa', skip: 'Bỏ qua', secret: 'Con số này chỉ ở trên màn hình. Không lưu, không gửi đi đâu.',
    once: 'Nếu mỗi năm về một lần, thì còn chừng', left: 'cái Tết',
    days: (n) => `Mỗi Tết năm ngày. ${n} ngày bên nhau.`, honest: 'Đếm đến năm 85 tuổi. Mong là còn nhiều hơn thế.',
    few: 'Thôi, không đếm nữa.', fewer: 'Tết này là cái Tết đáng về nhất.',
    incense: ways('Thắp một nén hương. Thưa là con đã về.', 'Thắp một cây nhang. Thưa là con đã về.', 'Thắp một cây hương. Thưa là con đã về.'), light: ways('Con về rồi ạ', 'Dạ, con về rồi', 'Dạ, con về rồi'),
    home: 'Tết, ông bà cũng về. Đêm nay nhà mình đông đủ.',
    after: 'Công việc sang năm vẫn còn. Sắp xếp công việc, về nhà thôi.', back: ways('Vào ăn cơm', 'Vô ăn cơm', 'Vô ăn cơm'), calendar: 'Đặt lịch về quê', share: 'Gửi hình này',
    shared: (n) => `Tôi còn chừng ${n} cái Tết ở nhà. Còn bạn?`, picture: ['Tôi còn chừng', 'cái Tết ở nhà', 'Còn bạn?'],
    event: 'Về quê ăn Tết', tickets: 'Mua vé về quê ăn Tết',
  },
  best: (n) => `Kỷ lục ${n} món`,
  // The child next door, whom every mother in Vietnam holds up as an example.
  against: (friend, home) => `Con nhà người ta: ${friend} món. Con nhà bà Lan: ${home} món.`,
  seen: (n, of) => (n ? `Đã ngắm ${n}/${of} nơi` : 'Chưa ngắm nơi nào'),
  look: 'Muốn dừng lại ngắm thì nhả ga.',
  sound: { on: 'Bật tiếng', off: 'Tắt tiếng' },
  told: {
    stage: `Chiếc xe máy chở đầy quà trên đường từ Sài Gòn về quê ở ${HOME.name}`,
    hold: 'Nhấn giữ màn hình hoặc phím cách để chạy. Thả ra để chậm lại.',
    release: 'Nhả ga!',
    hop: 'Nhảy! Phím mũi tên lên, hoặc nút bên trái.',
    next: (name, weight) => `Món tiếp theo: ${name}, ${weight}.`,
    tied: 'Đã buộc.',
    fell: (name) => `Rơi mất ${name}.`,
  },
  language: 'English',
  about: 'Giới thiệu',
  close: 'Đóng',
  by: 'Thực hiện:',
  licences: 'Phông chữ và mã nguồn mở',
  aboutText: [
    'Mỗi năm, những ngày giáp Tết, hàng triệu người rời thành phố về quê, nhiều người đi xe máy, mang theo tất cả những gì chở được. Nhiều khi là cả một cây quất.',
    'Hình vẽ phỏng theo tranh dân gian Đông Hồ ở Bắc Ninh: vài mảng màu tự nhiên in trước, nét đen in sau cùng. Tháng 12 năm 2025, UNESCO ghi danh nghề làm tranh này vào danh sách di sản cần bảo vệ khẩn cấp.',
    'Ngoài đời, xe máy chỉ được chở hàng cao tối đa 2 mét tính từ mặt đường. Tủ lạnh thì gửi xe tải nhé. Mũ bảo hiểm nhớ cài quai. Dê thì tùy.',
    'Trò chơi không gửi gì ra khỏi máy của bạn. Kỷ lục được lưu ngay trong trình duyệt này.',
  ],
  names: {
    banhchung: 'bánh chưng', kumquat: ways('cây quất', 'cây tắc', 'cây quất'), peach: 'cành mai', fridge: 'tủ lạnh', washer: 'máy giặt', tv: 'ti vi', rice: 'bao gạo', soda: 'thùng nước ngọt',
    hens: ways('đôi gà', 'cặp gà', 'cặp gà'), goat: 'con dê', fish: 'cá vàng', melon: 'dưa hấu', speaker: 'loa kéo', stools: 'ghế nhựa', fan: 'quạt điện', teddy: 'gấu bông to',
    blanket: ways('chăn con công', 'mền con công', 'mền con công'), cookies: 'hộp bánh quy', suitcase: 'va li', jug: 'bình nước',
  },
  mum: {
    hello: ways('Về rồi đấy à con?', 'Về rồi hả con?', 'Về rồi đó à con?'),
    late: ways('Chưa ai vào nhà đâu. Chờ con xông đất.', 'Chưa ai vô nhà đâu. Chờ con xông đất.', 'Chưa ai vô nhà mô. Chờ con xông đất.'),
    many: ways('Con khuân cả cái chợ về đấy à?', 'Con khiêng nguyên cái chợ về hả?', 'Con khiêng cả cái chợ về à?'),
    some: ways('Vẽ chuyện! Mua làm gì cho tốn tiền.', 'Bày đặt! Mua chi cho tốn tiền.', 'Bày vẽ! Mua chi cho tốn tiền.'),
    few: ways('Gầy quá con ạ.', 'Sao ốm dữ vậy con.', 'Răng ốm rứa con.'),
    none: ways('Về tay không à? … Con về là quà rồi.', 'Về tay không hả? … Con về là có quà rồi.'),
    noGoat: ways('Thế con dê đâu rồi?', 'Ủa con dê đâu rồi?', 'Rứa con dê mô rồi?'),
    itWalked: ways('Ơ, nó tự đi bộ về kìa.', 'Trời, nó tự đi bộ về kìa.', 'Ơ, hắn tự đi bộ về tề.'),
    last: 'Con về là được rồi.',
    about: {
      fridge: 'Nhà có tủ lạnh rồi mà con.',
      washer: ways('Mẹ giặt tay quen rồi, sạch hơn.'),
      tv: ways('To thế! Từ nay bố con quên cả ăn cơm.', 'Bự dữ! Từ nay ba con quên ăn cơm luôn.', 'To rứa! Từ ni bố con quên cả ăn cơm.'),
      rice: ways('Nhà mình trồng lúa mà con chở gạo về à?', 'Nhà mình làm ruộng mà con chở gạo về hả?'),
      hens: 'Thả ra vườn chơi với mười hai con kia đi.',
      goat: ways('Sao nó cứ nhìn quyển lịch nhà mình thế?', 'Sao nó cứ ngó cuốn lịch nhà mình hoài vậy?', 'Răng hắn cứ nhìn cuốn lịch nhà mình rứa?'),
      fish: ways('Ông Táo lên trời cả tuần rồi con ạ.', 'Ông Táo về trời cả tuần rồi con ơi.', 'Ông Táo về trời cả tuần rồi con ơi.'),
      melon: ways('Đã gõ thử chưa đấy?', 'Có gõ thử chưa đó?', 'Có gõ thử chưa đó?'),
      speaker: ways('Kiểu này cả xóm chuyển nhà mất.', 'Kiểu này cả xóm dọn nhà đi hết.'),
      stools: ways('May quá, mai đỡ phải sang hàng xóm mượn ghế.', 'Hên quá, mai khỏi qua hàng xóm mượn ghế.', 'May quá, mai khỏi qua hàng xóm mượn ghế.'),
      fan: ways('Rét thế này mà con mua quạt à?', 'Quạt cũ nhà mình còn chạy ro ro mà con.', 'Lạnh ri mà con mua quạt à?'),
      teddy: ways('Mua cho ai đây? Có người yêu rồi à?', 'Mua cho ai đây? Có bồ rồi hả?'),
      blanket: ways('Chăn con công! Hàng xịn đấy.', 'Mền con công! Hàng xịn đó nghen.', 'Mền con công! Hàng xịn đó.'),
      cookies: ways('Hay quá, mẹ đang thiếu hộp đựng kim chỉ.'),
      suitcase: ways('Toàn quần áo bẩn chứ gì?', 'Toàn đồ dơ không chứ gì?', 'Toàn áo quần dơ chứ chi?'),
      banhchung: ways('Mẹ vừa gói bốn chục cái. Giờ thành bốn hai.', 'Má mới gói bốn chục đòn bánh tét. Có thêm bánh chưng cho vui.'),
      kumquat: ways('Còn nguyên quả. Khéo thế, giống mẹ.', 'Còn nguyên trái. Khéo dữ, giống má.', 'Còn nguyên trái. Khéo rứa, giống mẹ.'),
      peach: ways('Ngoài này rét, nó có chịu nở không con?', 'Nhà có cây mai rồi. Giờ nó có đôi.'),
      soda: ways('Bọn trẻ con thức đến rằm mất.', 'Tụi nhỏ thức tới rằm luôn quá.', 'Bọn nhỏ thức tới rằm mất.'),
      jug: 'Nhà có giếng mà con.',
    },
  },
}

export const WORDS: Record<Lang, Words> = { en, vi }

/** A Vietnamese sentence ends on a small word that belongs to the breath before it: “con ạ”, “mẹ nhé”. No line may begin with that word. */
export const tied = (words: string): string => words.replace(/ (?=[^\s,.!?…”]{1,4}(?:[,.!?…”]|$))/g, '\u00a0')

/** Which of Mum's lines goes on the card: the ones that need no explaining come first. */
export const CARD_LINES: readonly GiftId[] = [
  'rice', 'washer', 'cookies', 'teddy', 'suitcase', 'tv', 'goat', 'fridge', 'fan', 'blanket',
  'jug', 'speaker', 'hens', 'stools', 'soda', 'melon', 'kumquat', 'banhchung', 'peach', 'fish',
]
export type { Words }

/** The first day of Tết, by the Vietnamese calendar. */
const TET: readonly [number, number, number][] = [[2027, 2, 6], [2028, 1, 26], [2029, 2, 13], [2030, 2, 2], [2031, 1, 23], [2032, 2, 11]]

const DAY = 86_400_000
/** The Tết that people are riding home for: the next one, or the one of this very week. */
function tet(now: Date): number {
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  const all = TET.map(([y, m, d]) => Date.UTC(y, m - 1, d))
  return all.find((t) => t > today - 7 * DAY) ?? all.at(-1)!
}

/** Whole days until the next Tết: 0 during its first week, undefined when it is too far off to count. */
export function daysToTet(now: Date): number | undefined {
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  const days = Math.round((tet(now) - today) / DAY)
  return days > 90 || days < -6 ? undefined : Math.max(0, days)
}

/** What the year that begins is called at home: 2027 is Đinh Mùi, a year of the goat. */
export function yearName(now: Date): string {
  const y = tetDay(0, now).getUTCFullYear()
  return `${['Canh', 'Tân', 'Nhâm', 'Quý', 'Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ'][y % 10]} ${['Thân', 'Dậu', 'Tuất', 'Hợi', 'Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi'][y % 12]}`
}

/** Days until the next Tết, however far off it is. */
export const daysLeft = (now: Date): number => {
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  const next = TET.map(([y, m, d]) => Date.UTC(y, m - 1, d)).find((t) => t >= today)
  return next === undefined ? 0 : Math.round((next - today) / DAY)
}

/** And from the fifth day of this one, when everybody has to go back, until the one after it. */
export function yearLong(now: Date): number {
  const i = TET.findIndex(([y, m, d]) => Date.UTC(y, m - 1, d) === tet(now))
  const after = TET[i + 1]
  return after ? Math.round((Date.UTC(after[0], after[1] - 1, after[2]) - tet(now)) / DAY) - 4 : 350
}

/** The date of a day counted from the first of the new year, which is 0. */
export const tetDay = (n: number, now: Date): Date => new Date(tet(now) + n * DAY)
