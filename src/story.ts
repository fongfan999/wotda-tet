import { WORDS, tetDay, yearName, type Lang } from './text.ts'
import { LENGTH, PLACES, type PlaceId } from './sim/road.ts'
import { LEGAL, type Meeting } from './sim/meetings.ts'
import type { Trip } from './sim/trip.ts'

/**
 * Everything anybody says. There is one phone in the house, Mum's, and four people use it. Nobody ever writes that they miss you. Each line
 * is about a thing, and each parent has an excuse for waiting: his rubbish, her pot. On the road nobody looks at you, everybody looks at
 * the goat.
 */
export type Line = Record<Lang, string>
const l = (vi: string, en: string): Line => ({ vi, en })

/** Who is typing on Mum's phone, or talking on the police radio. */
export type Hand = 'mum' | 'dad' | 'gran' | 'ti' | 'radio'
export interface Message extends Line { who: Hand; then?: Message; /** Over the radio: the young policewoman, and not just anybody. */ her?: true }
const m = (who: Hand, vi: string, en: string): Message => ({ who, vi, en })

// Messages ----------------------------------------------------------------------------------------

export const OPENING = [
  m('mum', 'Tết này có về không con?', 'Are you coming home this year?'),
  m('mum', 'Bận thì thôi con ạ, mẹ hỏi thế thôi.', 'If you’re busy, never mind. I’m only asking.'),
  m('mum', 'Mà mẹ giặt chăn của con rồi đấy.', 'I’ve washed your blanket, though.'),
] as const
export const ANSWER = l('Con về!', 'I’m coming home')
export const REPLY = m('mum', 'Ừ, con về là được rồi. Đừng mua gì nhé.', 'Just come home. That’s enough. Don’t buy anything.')
/** Dad, while you are still tying things on. Strangers are told what that means: when the year is over. */
export const no30th = (first: boolean): Message => m('dad', 'Năm nay không có 30 Tết đâu. Nhớ đấy. Bố.', first
  ? `Tết starts ${tetDay(-1, new Date()).toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'UTC' })} at midnight. Don’t be late. Dad.`
  : 'This year ends a day early. Don’t be late. Dad.')
export const PHOTO = m('mum', 'Chỗ nào đẹp thì dừng lại chụp cho mẹ nhé.', 'Stop somewhere nice and send me a picture.')
/** He is there before you have even left. Without this nobody would know what he is talking about when you get there. */
export const RUBBISH = m('mum', 'Bố con ra cổng đổ rác rồi.', 'Your father’s at the gate, taking out the rubbish.')
export const ROOSTER = m('dad', 'Gà để phần con được ba cân rồi. Nó chưa biết gì. Bố.', 'Your chicken is 3 kilos now. It suspects nothing. Dad.')
export const PHOTO_BACK = m('mum', 'Đẹp quá. Con ăn gì chưa?', 'Beautiful. Have you eaten?')

/**
 * The first ride tells a story: he is at the gate, he is still at the gate, and there is no rubbish left. Those `must` be said, and the rest
 * waits for them. A `high` one hangs at the top of the page, because what it is about is happening at the foot of it. In the caves, on the
 * last pass and wherever something crosses the road nobody writes.
 */
interface Post { place: PlaceId; at: number; message: Message; high?: true; must?: true }
const RIDE: readonly Post[] = [
  { place: 'rubber', at: 22, must: true, message: RUBBISH },
  { place: 'dunes', at: 28, message: { ...m('dad', 'Mẹ hỏi con đến đâu rồi. Bố.', 'Your mother wants to know where you are. Dad.'), then: m('mum', 'Mẹ có hỏi đâu.', 'I never asked.') } },
  { place: 'cape', at: 14, high: true, message: m('ti', 'Bác gặp mẹ cháu trên đường thì đừng bảo là cháu cao thêm sáu phân nhé!', 'If you see my mum on the road, don’t tell her I’ve grown 6 cm.') },
  { place: 'mai', at: 14, must: true, message: m('ti', 'Hôm nay ông đổ rác chín lần rồi ạ.', 'Your dad has taken out the rubbish nine times today.') },
  { place: 'river', at: 4, message: m('mum', 'Mẹ thức trông nồi bánh thôi, có chờ ai đâu.', 'I sat up all night with the cakes. I wasn’t waiting for anyone.') },
  { place: 'village', at: 14, must: true, message: m('mum', 'Hết rác rồi mà bố con vẫn đứng ngoài cổng.', 'We’ve run out of rubbish. Your father’s still at the gate.') },
]

/** After that they have other things on their minds, and there is more to look at than to read. The last one always comes near the village. */
const LATER: readonly { place: PlaceId; at: number }[] = [{ place: 'dunes', at: 28 }, { place: 'mai', at: 14 }, { place: 'river', at: 4 }]
const POOL: readonly Message[] = [
  m('dad', 'Tờ lịch cuối bố để dành cho con bóc. Bố.', 'I’ve saved you the last page of the calendar. Dad.'),
  m('gran', 'Bà vẫn gói cho cháu cái bánh con như hồi bé.', 'I wrapped your tiny cake, like when you were six.'),
  m('mum', 'Mưa suốt, mẹ hong chăn của con cạnh bếp, hơi ám khói.', 'I dried your blanket over the fire. It smells of smoke now.'),
  m('dad', 'Mạng đang khuyến mại, bố nạp thẻ cho con rồi. Bố.', 'They had an offer on. I topped up your phone. Dad.'),
  m('gran', 'Trong ấy có ai cho cháu ăn không?', 'Does anybody feed you down there?'),
  m('mum', 'Loa xã bật Happy New Year từ năm giờ sáng.', 'The village loudspeaker has played “Happy New Year” since 5 a.m. Only that.'),
  m('ti', 'Nhà mình đụng lợn, cháu được cái bong bóng!', 'We’re sharing a pig. I get the bladder. Football!'),
  m('mum', 'Nước mùi già mẹ đun lại hai lần rồi đấy. Về mà tắm.', 'There’s coriander in your bathwater. I’ve heated it twice.'),
  m('ti', 'Bác ơi, dê có tên chưa ạ?', 'Does the goat have a name?'),
  m('mum', 'Mặc thêm áo vào con, mẹ thấy rét.', 'Put a coat on. I’m cold.'),
  m('dad', 'Mẹ hỏi con còn ăn thịt đông không. Nấu mười một bát rồi. Bố.', 'Your mother asks if you still like jellied pork. She’s made eleven bowls. Dad.'),
  m('mum', 'Về đến đầu làng thì nhắn, mẹ còn bắc cơm.', 'Text me when you get here.'),
]
const SNORING = m('ti', 'Cụ bảo cụ thức chờ bác. Cụ đang ngáy ạ.', 'Great-Gran says she’s waiting up for you. She’s snoring.')
const LAST: readonly Message[] = [
  m('mum', 'Bố con đang đi đổ rác hộ hàng xóm rồi.', 'Your father’s taking out the neighbours’ rubbish now.'),
  SNORING,
  m('mum', 'Bố con đem cả chổi ra cổng rồi.', 'Your father has gone to sweep the road. All of it.'),
  m('gran', 'Bà không ngủ. Bà nhắm mắt nghe xe thôi.', 'I’m not asleep. I’m listening for your bike.'),
]

export interface Beat { x: number; message: Message; high: boolean; must: boolean }
const start = (id: PlaceId): number => Math.max(0, PLACES.find((p) => p.id === id)!.from)

/** The messages of one trip, in order. `home` is how many trips you have finished, and `heard` is what you know already when you set off. */
export function letters(home: number, heard: ReadonlySet<Message>): Beat[] {
  const post = ({ place, at, message, high, must }: Post): Beat => ({ x: start(place) + at, message, high: !!high, must: !!must })
  if (!home) return RIDE.filter((p) => !heard.has(p.message)).map(post)
  const from = (home - 1) * LATER.length
  return [...LATER.map((p, i) => post({ ...p, message: POOL[(from + i) % POOL.length]! })), post({ place: 'village', at: 14, message: LAST[(home - 1) % LAST.length]! })]
}
/** Tí has told on her. */
export const snoring = (home: number): boolean => !home || LAST[(home - 1) % LAST.length] === SNORING

/** Seconds a line stays: long enough to read it with half an eye on the road. */
export const reading = (words: string): number => Math.max(1.7, 0.8 + words.length / 16)

// People on the road ------------------------------------------------------------------------------

/** What somebody says, and who it is. No words: the bubble goes, and everybody looks. */
export interface Said extends Line { who: Speaker }
export type Speaker = 'captain' | 'officer' | 'bear' | 'goat' | 'friend0' | 'friend1' | 'friend2' | 'oldman' | 'oldwoman'
const s = (who: Speaker, vi: string, en: string): Said => ({ who, vi, en })

/** What the officers say in each beat of their scene. */
export function officers(beat: string, trip: Trip): Said | undefined {
  const goat = trip.aboard.some((g) => g.id === 'goat')
  switch (beat) {
    case 'bears': return s('captain', 'Một, hai, ba… bốn.', 'One, two, three… four.')
    case 'sir': return s('bear', 'Dạ, gấu bông ạ.', 'That’s a bear, sir.')
    case 'strap': return s('captain', 'Cài quai cho nó.', 'Do up its strap.')
    case 'again': return s('captain', 'Lại em à?', 'You again.')
    case 'salute': return trip.known ? s('captain', 'Cài quai rồi đấy. Thôi, đi đi em.', 'Strap’s done up. Off you go.') : s('captain', 'Chào em. Cho anh kiểm tra một chút.', 'Hello. Quick check.')
    // The tape says it, and it says it in big figures.
    case 'metres': return trip.measured > LEGAL ? undefined : s('captain', 'Gương mẫu.', 'Exemplary.')
    case 'limit': return s('officer', 'Quy định là 2 mét ạ.', 'The limit is two, sir.')
    case 'oversize': return s('captain', 'Thế này đâu phải hành lý.', 'That’s not luggage.')
    case 'where': return s('captain', 'Mũ của nó đâu?', 'Where’s its helmet?')
    case 'baa': return goat ? s('goat', 'Be… e… e.', 'Baa.') : s('goat', 'Gâu.', 'Woof.')
    case 'they': return s('captain', 'Ai cũng nói thế.', 'That’s what they all say.')
    case 'beep': return s('officer', 'Qua Hà Tĩnh bấm còi giúp em nhé.', 'After Ngang Pass, beep once for me.')
    case 'home': return s('officer', 'Mẹ em ở đó. Tết này em trực.', 'My mum lives there. I’m on duty this Tết.')
    case 'go': return trip.known ? undefined : s('captain', 'Ăn Tết vui nhé em.', 'Ride slowly. Happy New Year.')
  }
  return undefined
}

/** The old couple at the pot, who are not expecting anybody. */
export function couple(beat: string): Said | undefined {
  if (beat === 'who') return s('oldman', 'Ai rứa?', 'Who was that?')
  if (beat === 'someone') return s('oldwoman', 'Chắc người quen.', 'Someone we know, I think.')
  return undefined
}

/** Friends of the road: how they say hello, and goodbye. The last of them only waves. By then you know what it means. */
export function friend({ look, beat }: Meeting, again: boolean): Said | undefined {
  if (beat === 'along' && !look && !again) return s('friend0', 'Về quê hả? Đi chung cho vui!', 'Going home? Ride with us!')
  if (beat !== 'nearly') return undefined
  return [
    s('friend0', 'Tới nhà tui rồi! Đi cẩn thận nghe!', 'I’m home! Ride safe!'),
    s('friend1', 'Mạ tui đứng ngoài ngõ tề!', 'That’s my mum! And that was our gate.'),
  ][look]
}
/** Strangers who bring back what you have lost: the first, the next, and all the others while you go on standing there. North of the last pass they say it in their own words. */
export const dropped = (nth: number, north: boolean): Line => [
  north ? l('Em ơi, rơi đồ này!', 'Hey! You dropped this!') : l('Em ơi, rớt đồ nè!', 'Hey! You dropped this!'),
  north ? l('Cả cái này nữa!', 'And this!') : l('Cái này nữa nè!', 'And this!'),
  north ? l('Với cả… cái này.', 'And… this.') : l('Với… cái này nữa.', 'And… this.'),
][Math.min(nth, 2)]!
/** First somebody who rides past, then a whole bus, then the goat. */
export const STAND: readonly Line[] = [l('Em ơi, chân chống kìa!', 'Hey! Your kickstand’s down!'), l('CHÂN CHỐNG!!!', 'THE KICKSTAND!!!'), l('BE… E… E!!!', 'BAAA!!!')]
/** Name and one line, like a place: whoever has just gone by. */
export const NOTES = {
  ninja: { name: l('Ninja', 'The ninja'), signals: l('Xi nhan trái…', 'Signals one way.'), turns: l('…rẽ phải.', 'Goes the other.') },
  menu: { name: l('Thực đơn', 'The menu: goat'), line: l('Con dê đọc xong rồi.', 'The goat has read it.') },
} as const

/** The police radio follows the goat home. */
export function radio(place: PlaceId, trip: Trip): Message | undefined {
  const aboard = trip.aboard.some((g) => g.id === 'goat')
  if (trip.helmet !== 'goat') return undefined
  if (place === 'cham') return aboard
    ? m('radio', '“Dê vừa qua. Mũ vẫn đội.” “Rõ.”', '“Goat just passed. Helmet on.” “Copy.”')
    : m('radio', '“Dê vừa qua. Đi bộ.” “Mũ đâu?” “Vẫn đội.”', '“Goat just passed. On foot.” “Helmet?” “On.”')
  if (place === 'pass') return aboard
    ? m('radio', '“Dê đang ăn biển báo.” “Rõ… Biển gì?”', '“Goat is eating a road sign.” “Copy… Which one?”')
    : m('radio', '“Dê đang đi bộ.” “Đi đâu?” “Về quê ăn Tết.”', '“Goat on foot.” “Where to?” “Home for Tết.”')
  return undefined
}
/** `seen`: for so many metres one can see what they are talking about. `sign` is where the goat has found something to eat. */
export const radioed = (sign: number): { x: number; seen: number }[] => [{ x: start('cham') + 26, seen: 60 }, { x: sign + 1.6, seen: 15 }]
/** Everybody has been following this. And the policewoman has had a phone call from her own mother. */
export const radioHome = (goat: boolean): Message => ({ her: true, ...(goat
  ? m('radio', '“Dê đã về đến nhà. Mẹ em bảo có ai bấm còi trước cổng.” “Rõ. Chúc mừng năm mới.”', '“The goat is home. And somebody beeped at my mum’s.” “Copy. Happy New Year.”')
  : m('radio', '“Mẹ em bảo có ai bấm còi trước cổng.” “Rõ. Chúc mừng năm mới.”', '“Somebody beeped at my mum’s.” “Copy. Happy New Year.”')) })
/** The family with the bear, each time you meet them again. */
export const NEARLY: readonly (readonly Line[])[] = [
  [l('Sắp tới chưa ba?', 'Are we nearly there?'), l('Sắp rồi con.', 'Nearly.')],
  [l('Đến nơi rồi. Dậy đi con.', 'We’re here. Wake up.')],
]
/** At home the year has a name. */
export const newYear = (): Line => l(`Chúc mừng năm mới ${yearName(new Date())}!`, 'Happy New Year!')

/** What the village says when it hears your engine: a window lights up for each. The next years they have questions, the same ones as every village. */
export function windows(home: number, goat: boolean): readonly { x: number; line: Line }[] {
  const lan = l('Con nhà bà Lan!', 'Lan’s kid!')
  const load = goat ? l('Chở cả dê về kìa!', 'With a goat!') : l('Chở gì mà lắm thế!', 'Would you look at all that!')
  const said = !home ? [l('Xe ai đấy?', 'Whose bike is that?'), lan, load]
    : home % 2 ? [lan, load, l('Về bao giờ thế? Bao giờ lại đi?', 'Back already? When are you leaving?')]
    : [lan, load, l('Bao giờ cho làng ăn cỗ đấy?', 'So when is the wedding?')]
  return said.map((line, i) => ({ x: LENGTH - 52.4 + 8 * i, line }))
}

// Home --------------------------------------------------------------------------------------------

/** What this whole road has asked of you, he says last. */
export const GATE: Record<string, Line> = {
  rubbish: l('Bố đi đổ rác.', 'Just taking out the rubbish.'),
  tired: l('Mệt không?', 'Tired?'),
  letgo: l('Nhả ga được rồi con.', 'You can let go now.'),
}
/** The fifth morning. In Vietnam nobody has ever left home with less than they came with. */
export const LEAVE = {
  rice: l('Gạo nhà đấy, mang vào mà ăn.', 'It’s our own rice. Take it.'),
  hen: l('Thêm con gà nữa.', 'And one more hen.'),
  eggs: l('Trứng để trên cùng, đừng làm vỡ đấy.', 'The eggs are on top. Don’t break them.'),
  when: l('Bao giờ con lại về?', 'When will you be back?'),
  tet: l('Tết ạ!', 'At Tết!'),
  // Nobody has asked him.
  bin: l('Bố tiện đường đi đổ rác thôi.', 'I was taking out the rubbish anyway.'),
} as const
/** Every year after that she has only one thing to say, and you are already riding. */
export const LEAVING = [
  l('Trứng vẫn để trên cùng đấy!', 'The eggs are on top again!'),
  l('Mang vào mà ăn, trong ấy cái gì cũng đắt!', 'Take it! Everything costs too much down there.'),
  l('Tay lái còn treo được mà!', 'There’s still room on the handlebars!'),
  l('Đến nơi nhắn mẹ nhé!', 'Text me when you get there!'),
] as const

export const HOME = {
  signalled: l('Em xi nhan rồi còn gì!', 'What? I signalled.'),
  holes: l('Em chỉ ổ gà cho bác suốt nghìn bảy cây đấy.', 'I was pointing out every pothole. For 1,700 km.'),
  behind: l('Không nhận ra em à?', 'You didn’t know your own sister?'),
  early: l('Năm nay bác về thế là sớm đấy.', 'You’re early. By your standards.'),
  latest: l('Vừa kịp Tết. Tết sang năm.', 'Just in time for Tết. Next year’s.'),
  mother: l('Mẹ!', 'Mum!'),
  tall: l('Cao thế này rồi cơ à.', 'Look how tall you are.'),
  taller: l('Lại cao nữa rồi.', 'Taller again.'),
  // What all those clothes are for, in case somebody has been wondering since Saigon.
  night: l('Đêm rồi mà mẹ vẫn che nắng ạ?', 'Mum, all that is for the sun. It’s night.'),
  helmet: l('Sao con dê lại đội mũ bảo hiểm?', 'Why is the goat wearing a helmet?'),
  awake: l('Bà có ngủ đâu.', 'I wasn’t asleep.'),
  tear: l('Bóc đi con.', 'Go on, tear it off.'),
  ate: l('Nó ăn mất năm cũ rồi!', 'It ate the old year!'),
  // For anybody who has wondered all the way why it is a goat.
  allowed: l('Kệ nó, năm nay năm Mùi mà.', 'It’s allowed. Year of the Goat.'),
  eaten: l('Ăn cơm chưa con?', 'Have you eaten?'),
  notYet: l('Chưa ạ!', 'Not yet!'),
  first: l('Dê xông đất. Đúng năm của nó.', 'The goat went in first. Well, it’s the Year of the Goat.'),
  firstAny: l('Dê xông đất đấy. Để xem.', 'The goat went in first. We’ll see.'),
  dog: l('Chó đến nhà thì sang.', 'A dog at the door means a rich year.'),
  lucky: l('Cụ mừng tuổi cháu.', 'Here. Lucky money.'),
  // Nobody in Vietnam has ever seen that money again.
  keep: l('Đưa đây bà giữ cho.', 'Give it to me. I’ll look after it.'),
  smile: l('Cười lên nào!', 'Smile!'),
  sit: l('Vào mâm đi con, nguội hết bây giờ.', 'Come and sit. It’s getting cold.'),
} as const
/** Your sister had something of yours under her seat. */
export const found = (place: PlaceId): Line => (place === 'village'
  ? l('Vừa nãy bác đánh rơi này.', 'You dropped this. Five minutes ago.')
  : l(`${WORDS.vi.places[place]}. Bác đánh rơi này.`, `You dropped this in ${WORDS.en.places[place]}.`))
export const FRIDGE = l('Tủ lạnh mà cũng đánh rơi được.', 'How do you even drop a fridge?')
