import type { GiftId } from './sim/gifts.ts'
import type { PlaceId } from './sim/road.ts'
import type { Hand } from './story.ts'

export type Lang = 'en' | 'vi'

/** Something short and true about a place, one for the first time and one for the next. Most people ride once, so the better one comes first. */
export type Captions = Record<PlaceId, readonly [string, string]>

interface Words {
  title: string
  /** Under the title: how long until Tết, and what that is. */
  days(days: number | undefined): string
  dared(n: number, here: boolean): string
  /** What Mum writes to somebody who has been home before. */
  ask(days: number | undefined): string
  mumAt: string
  drop: { touch: string; mouse: string }
  twist: { touch: string; mouse: string }
  basket: { touch: string; mouse: string }
  /** Said once, to somebody who has just lost something for the first time, and once to somebody who has never stopped anywhere. */
  ease: { touch: string; mouse: string }
  stop: { touch: string; mouse: string }
  /** And once a trip, until you have done it, when nobody else is going to bring what you have lost. */
  lost: { touch: string; mouse: string }
  more(n: number): string
  turn: string
  ride: string
  hold: { touch: string; mouse: string }
  release: string
  onward: { touch: string; mouse: string }
  beep: string
  kilos(n: number): string
  /** As long as you have them all, and once something is missing. */
  gifts(n: number, of?: number): string
  /** The one to beat, if there is one, on the line at the top. */
  friend(n: number): string
  km(n: number): string
  /** When you will be home, going on like this. */
  due(clock: string): string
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
  /** On the picture you find when you come back to a ride. */
  afresh: string
  text: { button: string; words: string }
  best(n: number): string
  /** After a dare: how the two of you did. */
  against(friend: number, home: number): string
  /** Under the postmarks you have got, and for whoever has hardly any yet. */
  seen(n: number, of: number): string
  look: string
  sound: { on: string; off: string }
  /** For whoever listens to this page instead of looking at it. */
  told: { stage: string; hold: string; release: string; next(name: string, weight: string): string; tied: string; fell(name: string): string }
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
  dared: (n, here) => `Your friend got ${n || 'none'} ${here ? 'of these' : n === 1 ? 'gift' : n ? 'gifts' : 'of the gifts'} home. Your turn.`,
  ask: (n) => (n === undefined ? 'There are still rice cakes left. Come back.' : n > 30 ? 'You’re not coming on that motorbike again, are you?' : n > 7 ? 'Your father has painted the gate.' : n > 1 ? 'I’ve bought the leaves for the rice cakes.' : 'Your father keeps looking at the gate.'),
  mumAt: 'Mum · 05:58',
  drop: { touch: 'Slide, then let go', mouse: 'Move with the mouse or\u00a0←\u00a0→, drop with a click or\u00a0Space' },
  twist: { touch: 'Turn it, if that fits better', mouse: 'R turns it, if that fits better' },
  basket: { touch: 'The basket is free too', mouse: 'The basket is free too' },
  ease: { touch: 'Let go before bumps', mouse: 'Let go before bumps' },
  stop: { touch: 'Let go to stop and look', mouse: 'Let go to stop and look' },
  lost: { touch: 'Stop, and somebody brings it back', mouse: 'Stop, and somebody brings it back' },
  more: (n) => (n === 1 ? 'Last one' : `${n - 1} more`),
  turn: 'Turn',
  ride: 'Ride home',
  hold: { touch: 'Hold', mouse: 'Hold the mouse or Space' },
  release: 'Let go!',
  onward: { touch: 'Hold to ride on', mouse: 'Hold the mouse or Space to ride on' },
  beep: 'Beep',
  kilos: (n) => `${n} kg`,
  gifts: (n, of = n) => (n < of ? `${n} of ${of} gifts` : n === 1 ? '1 gift' : `${n} gifts`),
  friend: (n) => `friend ${n}`,
  km: (n) => `${n.toLocaleString('en-GB')} km`,
  due: (clock) => `home by ${clock}`,
  from: 'Saigon',
  places: { city: 'Saigon', rubber: 'Đồng Nai', dunes: 'Mũi Né', cham: 'Phan Rang', bay: 'Nha Trang', cape: 'Phú Yên', mai: 'An Nhơn', lantern: 'Hội An', dragon: 'Đà Nẵng', pass: 'Hải Vân Pass', river: 'Huế', caves: 'Phong Nha', doong: 'Sơn Đoòng', ngang: 'Ngang Pass', karst: 'Ninh Bình', village: 'Nearly home' },
  lines: {
    city: ['Everyone left early to beat the traffic. This is the traffic.', 'The flower boats have come up from the Mekong.'],
    rubber: ['The South has no autumn. Nobody told the rubber trees.', 'The rubber trees turn red just before Tết.'],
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
  of: (packed, friend) => `of ${packed} got home${friend === undefined ? '' : ` · your friend: ${friend}`}`,
  result: (packed, home) => {
    if (!packed) return 'You left Saigon with nothing but the dog.'
    if (packed === 1) return `1 gift left Saigon. ${home ? 'It got home.' : 'It didn’t get home.'}`
    return `${packed} gifts left Saigon. ${home < packed ? home || 'None' : packed === 2 ? 'Both' : `All ${home}`} got home.`
  },
  shareText: (packed, home, link) => {
    if (!packed) return 'I rode 1,700 km home for Tết with nothing but the dog.'
    if (!home) return `I left Saigon with ${packed === 1 ? '1 gift' : `${packed} gifts`} on my motorbike and got home for Tết with none.${link ? ' Your turn.' : ''}`
    const got = home < packed ? `${home} of ${packed} gifts` : packed === 1 ? 'my one gift' : packed === 2 ? 'both gifts' : `all ${packed} gifts`
    return `I got ${got} home for Tết on ${packed === 1 ? 'a' : 'one'} motorbike.${link ? ' Same gifts, same road: your turn.' : ''}`
  },
  send: 'Send to a friend',
  save: 'Save picture',
  keep: { touch: 'Hold the picture to save it, or take a screenshot', mouse: 'Right-click the picture to save it' },
  copy: 'Copy link',
  copied: 'Copied',
  next: 'Next Tết',
  again: 'Same gifts again',
  afresh: 'Start again',
  text: { button: 'Text your mum', words: 'I’ve eaten, Mum.' },
  best: (n) => `Best: ${n}`,
  against: (friend, home) => `Your friend got ${friend || 'none'} home. You got ${home || 'none'}.`,
  seen: (n, of) => `${n || 'None'} of ${of} places seen`,
  look: 'Let go of the gas to stop and look.',
  sound: { on: 'Turn sound on', off: 'Turn sound off' },
  told: {
    stage: 'A loaded motorbike on the road from Saigon to a village in the north',
    hold: 'Hold the screen or the space bar to ride. Let go to slow down.',
    release: 'Let go!',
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
      fan: 'A fan? In this cold?',
      teddy: 'Who is this for? Are you seeing someone?',
      blanket: 'The peacock one! Now this is quality.',
      cookies: 'Perfect. I need something to keep my thread in.',
      suitcase: 'All laundry, isn’t it?',
      banhchung: 'I made forty of these. Two more can’t hurt.',
      kumquat: 'Every kumquat still on it. That’s my child.',
      peach: 'It’s cold up here. Will it still open?',
      soda: 'The children will be awake until March.',
      jug: 'We have a well.',
    },
  },
}

const vi: Words = {
  title: 'Về Quê Ăn Tết',
  days: (n) => (n === undefined ? 'Tết đến là ai cũng về nhà.' : !n ? 'Tết rồi. Ai cũng về nhà.' : n === 1 ? 'Mai là Tết rồi. Ai cũng về nhà.' : `Còn ${n} ngày nữa là Tết. Ai cũng về nhà.`),
  dared: (n) => (n ? `Có người chở được ${n}\u00a0món về đến nhà rồi đấy. Thử\u00a0xem!` : 'Có người về đến nhà tay\u00a0không. Thử\u00a0xem!'),
  ask: (n) => (n === undefined ? 'Vẫn còn bánh chưng đấy. Lại về đi con.' : n > 30 ? 'Đã mua vé xe chưa con?' : n > 7 ? 'Bố vừa sơn lại cổng.' : n > 1 ? 'Mẹ mua lá dong rồi.' : 'Bố cứ nhìn ra cổng mãi.'),
  mumAt: 'Mẹ · 05:58',
  drop: { touch: 'Kéo rồi thả tay', mouse: 'Di chuột hoặc phím\u00a0←\u00a0→, bấm\u00a0chuột hoặc phím\u00a0cách để\u00a0thả' },
  twist: { touch: 'Xoay thử cho vừa', mouse: 'Bấm R để xoay cho vừa' },
  basket: { touch: 'Giỏ trước còn trống kìa', mouse: 'Giỏ trước còn trống kìa' },
  ease: { touch: 'Nhả ga trước ổ gà', mouse: 'Nhả ga trước ổ gà' },
  stop: { touch: 'Nhả ga để dừng lại ngắm', mouse: 'Nhả ga để dừng lại ngắm' },
  lost: { touch: 'Dừng lại đi, có người mang trả', mouse: 'Dừng lại đi, có người mang trả' },
  more: (n) => (n === 1 ? 'Món cuối cùng' : `Còn ${n - 1} món`),
  turn: 'Xoay',
  ride: 'Về quê',
  // Not "thả tay": on a motorbike that is riding without hands.
  hold: { touch: 'Nhấn giữ', mouse: 'Giữ chuột hoặc phím cách' },
  release: 'Nhả ga!',
  onward: { touch: 'Nhấn giữ để đi tiếp', mouse: 'Giữ chuột hoặc phím cách để đi tiếp' },
  beep: 'Bấm còi',
  kilos: (n) => `${String(n).replace('.', ',')} kg`,
  gifts: (n, of = n) => (n < of ? `${n}/${of} món` : `${n} món quà`),
  friend: (n) => `người ta ${n}`,
  km: (n) => `còn ${n.toLocaleString('vi-VN')} km`,
  due: (clock) => `${clock} đến nhà`,
  from: 'Sài Gòn',
  places: { city: 'Sài Gòn', rubber: 'Đồng Nai', dunes: 'Mũi Né', cham: 'Phan Rang', bay: 'Nha Trang', cape: 'Phú Yên', mai: 'An Nhơn', lantern: 'Hội An', dragon: 'Đà Nẵng', pass: 'Đèo Hải Vân', river: 'Huế', caves: 'Phong Nha', doong: 'Sơn Đoòng', ngang: 'Đèo Ngang', karst: 'Ninh Bình', village: 'Sắp về đến nhà' },
  lines: {
    city: ['Ai cũng đi sớm cho khỏi kẹt xe. Thế là kẹt xe từ sớm.', 'Ghe hoa miền Tây đã lên tới bến.'],
    rubber: ['Miền Nam làm gì có mùa thu. Cao su đâu có biết.', 'Cứ gần Tết, rừng cao su lại đỏ lá.'],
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
  writes: { mum: 'Mẹ', dad: 'Mẹ', ti: 'Tí, máy của bà ngoại', gran: 'Bà, máy của mẹ', radio: 'Bộ đàm CSGT' },
  page: (d) => ({ band: d < 30 ? 'Tháng Chạp' : `Giêng ${yearName(new Date())}`, note: ({ 26: 'mua lá dong', 27: 'gói bánh', 28: 'đụng lợn', 29: 'con về', 31: 'nhà ngoại', 32: 'thầy cô', 33: 'hóa vàng', 34: 'con đi' } as Record<number, string>)[d] ?? '' }),
  year: (now) => `Tết ${yearName(now)}`,
  only: () => ({ band: 'Chỉ còn', when: 'ngày nữa là Tết' }),
  seal: ['Đủ cả'],
  of: (packed, friend) => `trên ${packed} món về đến nhà${friend === undefined ? '' : ` · người ta: ${friend}`}`,
  result: (packed, home) => {
    if (!packed) return 'Rời Sài Gòn chỉ có mỗi con chó đi cùng.'
    if (packed === 1 && home) return 'Rời Sài Gòn 1 món, về đến nhà vẫn còn.'
    return `Rời Sài Gòn ${packed} món, về nhà ${home >= packed ? `đủ cả ${home}` : home ? `còn ${home}` : 'chẳng còn món nào'}.`
  },
  shareText: (packed, home, link) => {
    if (!packed) return 'Chạy 1.700 cây số về quê ăn Tết, trên xe chỉ có mỗi con chó.'
    const got = !home ? 'chẳng còn món nào' : packed === 1 ? 'vẫn còn' : home < packed ? `còn ${home}` : `đủ cả ${home}`
    return `Chở ${packed} món quà về quê ăn Tết, đến nhà ${got}.${link ? ' Đồ y chang, đường y chang: tới lượt bạn.' : ''}`
  },
  send: 'Khoe với bạn bè',
  save: 'Lưu ảnh',
  keep: { touch: 'Nhấn giữ ảnh để lưu, hoặc chụp màn hình', mouse: 'Bấm chuột phải vào ảnh để lưu' },
  copy: 'Sao chép liên kết',
  copied: 'Đã sao chép',
  next: 'Tết sau',
  again: 'Chở lại lần nữa',
  afresh: 'Đi lại từ đầu',
  text: { button: 'Nhắn cho mẹ', words: 'Con ăn rồi mẹ ạ.' },
  best: (n) => `Kỷ lục ${n} món`,
  // The child next door, whom every mother in Vietnam holds up as an example.
  against: (friend, home) => `Con nhà người ta: ${friend} món. Con nhà bà Lan: ${home} món.`,
  seen: (n, of) => (n ? `Đã ngắm ${n}/${of} nơi` : 'Chưa ngắm nơi nào'),
  look: 'Muốn dừng lại ngắm thì nhả ga.',
  sound: { on: 'Bật tiếng', off: 'Tắt tiếng' },
  told: {
    stage: 'Chiếc xe máy chở đầy quà trên đường từ Sài Gòn về một làng quê miền Bắc',
    hold: 'Nhấn giữ màn hình hoặc phím cách để chạy. Thả ra để chậm lại.',
    release: 'Nhả ga!',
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
    banhchung: 'bánh chưng', kumquat: 'cây quất', peach: 'cành mai', fridge: 'tủ lạnh', washer: 'máy giặt', tv: 'ti vi', rice: 'bao gạo', soda: 'thùng nước ngọt',
    hens: 'đôi gà', goat: 'con dê', fish: 'cá vàng', melon: 'dưa hấu', speaker: 'loa kéo', stools: 'ghế nhựa', fan: 'quạt điện', teddy: 'gấu bông to',
    blanket: 'chăn con công', cookies: 'hộp bánh quy', suitcase: 'va li', jug: 'bình nước',
  },
  mum: {
    hello: 'Về rồi đấy à con?',
    late: 'Chưa ai vào nhà đâu. Chờ con xông đất.',
    many: 'Con khuân cả cái chợ về đấy à?',
    some: 'Vẽ chuyện! Mua làm gì cho tốn tiền.',
    few: 'Gầy quá con ạ.',
    none: 'Về tay không à? … Con về là quà rồi.',
    noGoat: 'Thế con dê đâu rồi?',
    itWalked: 'Ơ, nó tự đi bộ về kìa.',
    last: 'Con về là được rồi.',
    about: {
      fridge: 'Nhà có tủ lạnh rồi mà con.',
      washer: 'Mẹ giặt tay quen rồi, sạch hơn.',
      tv: 'To thế! Từ nay bố con quên cả ăn cơm.',
      rice: 'Nhà mình trồng lúa mà con chở gạo về à?',
      hens: 'Thả ra vườn chơi với mười hai con kia đi.',
      goat: 'Sao nó cứ nhìn quyển lịch nhà mình thế?',
      fish: 'Ông Táo lên trời cả tuần rồi con ạ.',
      melon: 'Đã gõ thử chưa đấy?',
      speaker: 'Kiểu này cả xóm chuyển nhà mất.',
      stools: 'May quá, mai đỡ phải sang hàng xóm mượn ghế.',
      fan: 'Rét thế này mà con mua quạt à?',
      teddy: 'Mua cho ai đây? Có người yêu rồi à?',
      blanket: 'Chăn con công! Hàng xịn đấy.',
      cookies: 'Hay quá, mẹ đang thiếu hộp đựng kim chỉ.',
      suitcase: 'Toàn quần áo bẩn chứ gì?',
      banhchung: 'Mẹ vừa gói bốn chục cái. Giờ thành bốn hai.',
      kumquat: 'Còn nguyên quả. Khéo thế, giống mẹ.',
      peach: 'Ngoài này rét, nó có chịu nở không con?',
      soda: 'Bọn trẻ con thức đến rằm mất.',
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
