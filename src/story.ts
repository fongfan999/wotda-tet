import { WORDS, tetDay, yearName, type Lang } from './text.ts'
import { SOUTH, kin } from './kin.ts'
import { HOME } from './sim/route.ts'
import { LENGTH, fromOf as start, type PlaceId } from './sim/road.ts'
import { LEGAL, type Meeting } from './sim/meetings.ts'
import type { Trip } from './sim/trip.ts'
import type { GiftId } from './sim/gifts.ts'

/**
 * Everything anybody says. There is one phone in the house, Mum's, and four people use it. Nobody ever writes that they miss you. Each line
 * is about a thing, and each parent has an excuse for waiting: his rubbish, her pot. On the road nobody looks at you, everybody looks at
 * the goat.
 */
export type Line = Record<Lang, string>
/** The same in the south, and in the centre. Where even the thing itself is another one there, strangers read about that one, too. */
type Ways = readonly [nam?: string | readonly [vi: string, en: string], trung?: string | readonly [vi: string, en: string]]
const own = (vi: string, en: string, [nam, trung]: Ways): Line => {
  const mine = HOME.tongue === 'nam' ? nam : HOME.tongue === 'trung' ? trung ?? (SOUTH ? nam : undefined) : undefined
  return typeof mine === 'object' ? { vi: kin(mine[0]), en: mine[1] } : { vi: kin(mine ?? vi), en }
}
const l = (vi: string, en: string, ...ways: Ways): Line => own(vi, en, ways)

/** Who is typing on Mum's phone, or talking on the police radio. */
export type Hand = 'mum' | 'dad' | 'gran' | 'ti' | 'radio'
export interface Message extends Line { who: Hand; then?: Message; /** Over the radio: the young policewoman, and not just anybody. */ her?: true }
const m = (who: Hand, vi: string, en: string, ...ways: Ways): Message => ({ who, ...own(vi, en, ways) })

// Messages ----------------------------------------------------------------------------------------

/** The two years before this one. There was only one answer then, too, and it was the wrong one. */
export const BEFORE = [
  { ago: 2, asks: m('mum', 'Tết này có về không con?', 'Are you coming home for Tết?', undefined, 'Tết ni có về không con?'), busy: l('Con bận, mẹ ạ', 'I’m busy, Mum', 'Con bận rồi má', 'Con bận rồi mẹ'), then: m('mum', 'Ừ, bận thì thôi. Sang năm nhé con.', 'All right. Next year, then.', 'Ừ, bận thì thôi. Sang năm nghen con.', 'Ừ, bận thì thôi. Sang năm nghe con.') },
  { ago: 1, asks: m('mum', 'Năm nay có về được không con?', 'Can you make it this year?', 'Năm nay con về được không?', 'Năm ni có về được không con?'), busy: l('Năm nay con cũng bận…', 'Busy again, Mum…', 'Năm nay con cũng kẹt rồi…', 'Năm ni con cũng bận…'), then: m('mum', 'Không sao đâu con. Mẹ vẫn để phần.', 'It’s all right. I’ve kept you a plate.', 'Hổng sao đâu con. Má vẫn để phần.', 'Không can chi con. Mẹ vẫn để phần.') },
] as const
export const OPENING = [
  m('mum', 'Tết này có về không con?', 'Are you coming home this year?', undefined, 'Tết ni có về không con?'),
  m('mum', 'Bận thì thôi con ạ, mẹ hỏi thế thôi.', 'If you’re busy, never mind. I’m only asking.', 'Bận thì thôi nghen con, má hỏi vậy thôi.', 'Bận thì thôi con, mẹ hỏi rứa thôi.'),
  m('mum', 'Mà mẹ giặt chăn của con rồi đấy.', 'I’ve washed your blanket, though.', 'Mà má giặt mền cho con rồi đó.', 'Mà mẹ giặt mền cho con rồi đó.'),
] as const
export const ANSWER = l('Con về!', 'I’m coming home')
export const REPLY = m('mum', 'Ừ, con về là được rồi. Đừng mua gì nhé.', 'Just come home. That’s enough. Don’t buy anything.', 'Ừ, con về là được rồi. Đừng có mua gì nghen.', 'Ừ, con về là được rồi. Đừng mua chi hết nghe.')
/** Dad, while you are still tying things on. Strangers are told what that means: when the year is over. */
export const no30th = (first: boolean): Message => m('dad', 'Năm nay không có 30 Tết đâu. Nhớ đấy. Bố.', first
  ? `Tết starts ${tetDay(-1, new Date()).toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'UTC' })} at midnight. Don’t be late. Dad.`
  : 'This year ends a day early. Don’t be late. Dad.', 'Năm nay không có 30 Tết đâu. Nhớ nghen. Ba.', 'Năm ni không có 30 Tết mô. Nhớ nghe con. Bố.')
export const PHOTO = m('mum', 'Chỗ nào đẹp thì dừng lại chụp cho mẹ nhé.', 'Stop somewhere nice and send me a picture.', 'Chỗ nào đẹp thì ghé chụp cho má coi nghen.', 'Chỗ mô đẹp thì dừng lại chụp cho mẹ với nghe.')
/** He is there before you have even left. Without this nobody would know what he is talking about when you get there. */
export const RUBBISH = m('mum', 'Bố con ra cổng đổ rác rồi.', 'Your father’s at the gate, taking out the rubbish.', 'Ba con ra ngõ đổ rác rồi.', 'Bố con ra ngõ đổ rác rồi.')
export const ROOSTER = m('dad', 'Gà để phần con được ba cân rồi. Nó chưa biết gì. Bố.', 'Your chicken is 3 kilos now. It suspects nothing. Dad.', 'Con gà để dành cho con được ba ký rồi. Nó chưa hay gì hết. Ba.', 'Con gà để phần con được ba ký rồi. Hắn chưa biết chi hết. Bố.')
export const PHOTO_BACK = m('mum', 'Đẹp quá. Con ăn gì chưa?', 'Beautiful. Have you eaten?', 'Đẹp quá. Ăn uống gì chưa con?', 'Đẹp quá. Ăn chi chưa con?')

/**
 * The first ride tells a story: he is at the gate, he is still at the gate, and there is no rubbish left. Those `must` be said, and the rest
 * waits for them. A `high` one hangs at the top of the page, because what it is about is happening at the foot of it. In the caves, on the
 * last pass and wherever something crosses the road nobody writes.
 */
/** So many metres into the first of these places that is on your way. */
type Where = readonly (readonly [PlaceId, number])[]
const whereabouts = (at: Where): number => at.map(([place, m]) => start(place) + m).find((x) => x < Infinity) ?? Infinity
interface Post { at: Where; message: Message; high?: true; must?: true }
const RIDE: readonly Post[] = [
  { at: [['rubber', 22], ['mekong', 44]], must: true, message: RUBBISH },
  { at: [['dunes', 28]], message: { ...m('dad', 'Mẹ hỏi con đến đâu rồi. Bố.', 'Your mother wants to know where you are. Dad.', 'Má hỏi con tới đâu rồi. Ba.', 'Mẹ hỏi con tới mô rồi. Bố.'), then: m('mum', 'Mẹ có hỏi đâu.', 'I never asked.', 'Má có hỏi hồi nào đâu.', 'Mẹ có hỏi mô.') } },
  { at: [['cape', 14], ['highland', 14]], high: true, message: m('ti', 'Bác gặp mẹ cháu trên đường thì đừng bảo là cháu cao thêm sáu phân nhé!', 'If you see my mum on the road, don’t tell her I’ve grown 6 cm.', 'Có gặp má con trên đường thì đừng nói con cao thêm sáu phân nghen!', 'Có gặp mẹ cháu trên đường thì đừng nói cháu cao thêm sáu phân nghe!') },
  { at: [['mai', 14], ['vinhhy', 14], ['dunes', 14], ['vungtau', 44], ['market', 44]], must: true, message: m('ti', 'Hôm nay ông đổ rác chín lần rồi ạ.', 'Your dad has taken out the rubbish nine times today.', 'Bữa nay ông ngoại đổ rác chín lần rồi đó!', 'Hôm ni ông đổ rác chín lần rồi tề!') },
  { at: [['river', 4]], message: m('mum', 'Mẹ thức trông nồi bánh thôi, có chờ ai đâu.', 'I sat up all night with the cakes. I wasn’t waiting for anyone.', 'Má thức canh nồi bánh thôi, chờ ai đâu.', 'Mẹ thức canh nồi bánh thôi, có chờ ai mô.') },
  { at: [['village', 14]], must: true, message: m('mum', 'Hết rác rồi mà bố con vẫn đứng ngoài cổng.', 'We’ve run out of rubbish. Your father’s still at the gate.', 'Hết rác rồi mà ba con còn đứng ngoài ngõ.', 'Hết rác rồi mà bố con còn đứng ngoài ngõ.') },
]

/** After that they have other things on their minds, and there is more to look at than to read. The last one always comes near the village. */
const LATER: readonly Where[] = [[['dunes', 28], ['vungtau', 44], ['mekong', 44]], [['mai', 14], ['vinhhy', 14], ['market', 44]], [['river', 4], ['highland', 14]]]
const POOL: readonly Message[] = [
  m('dad', 'Tờ lịch cuối bố để dành cho con bóc. Bố.', 'I’ve saved you the last page of the calendar. Dad.', 'Tờ lịch cuối ba để dành cho con xé. Ba.', 'Tờ lịch cuối bố để dành cho con xé. Bố.'),
  m('gran', 'Bà vẫn gói cho cháu cái bánh con như hồi bé.', 'I wrapped your tiny cake, like when you were six.', 'Bà gói cho con cái bánh nhỏ xíu như hồi con nít.', 'Bà gói cho cháu cái bánh nhỏ như hồi nớ.'),
  m('mum', 'Mưa suốt, mẹ hong chăn của con cạnh bếp, hơi ám khói.', 'I dried your blanket over the fire. It smells of smoke now.', ['Má phơi mền cho con rồi, thơm mùi nắng.', 'I’ve hung your blanket outside. It smells of sun.'], 'Mưa hoài, mẹ hong mền cho con cạnh bếp, hơi ám khói.'),
  m('dad', 'Mạng đang khuyến mại, bố nạp thẻ cho con rồi. Bố.', 'They had an offer on. I topped up your phone. Dad.', 'Nhà mạng đang khuyến mãi, ba nạp card cho con rồi. Ba.', 'Nhà mạng đang khuyến mãi, bố nạp card cho con rồi. Bố.'),
  m('gran', 'Trong ấy có ai cho cháu ăn không?', 'Does anybody feed you down there?', 'Ở Sài Gòn có ai nấu cho con ăn không?', 'Trong nớ có ai cho cháu ăn không?'),
  m('mum', 'Loa xã bật Happy New Year từ năm giờ sáng.', 'The village loudspeaker has played “Happy New Year” since 5 a.m. Only that.', 'Loa xã mở Happy New Year từ năm giờ sáng.', 'Loa xã mở Happy New Year từ năm giờ sáng.'),
  m('ti', 'Nhà mình đụng lợn, cháu được cái bong bóng!', 'We’re sharing a pig. I get the bladder. Football!', 'Nhà mình làm heo, con được cái bong bóng!', 'Nhà mình làm heo, cháu được cái bong bóng!'),
  m('mum', 'Nước mùi già mẹ đun lại hai lần rồi đấy. Về mà tắm.', 'There’s coriander in your bathwater. I’ve heated it twice.', ['Nồi thịt kho hột vịt má hâm lại ba lần rồi đó.', 'I’ve warmed up the pork and eggs three times now.'], ['Bánh tét vớt rồi, mẹ để phần con đòn to nhất.', 'The rice cakes are done. The biggest one is yours.']),
  m('ti', 'Bác ơi, dê có tên chưa ạ?', 'Does the goat have a name?', 'Con dê có tên chưa vậy?', 'Con dê có tên chưa rứa?'),
  m('mum', 'Mặc thêm áo vào con, mẹ thấy rét.', 'Put a coat on. I’m cold.', ['Nắng lắm, đội nón vô nghen con.', 'It’s hot. Put a hat on.'], 'Mặc thêm áo vô con, mẹ thấy lạnh.'),
  m('dad', 'Mẹ hỏi con còn ăn thịt đông không. Nấu mười một bát rồi. Bố.', 'Your mother asks if you still like jellied pork. She’s made eleven bowls. Dad.', ['Má hỏi con còn ăn khổ qua dồn thịt không. Nấu mười một trái rồi. Ba.', 'Your mother asks if you still like stuffed bitter melon. She’s made eleven. Dad.'], ['Mẹ hỏi con còn ăn dưa món không. Muối ba hũ rồi. Bố.', 'Your mother asks if you still like pickles. She’s made three jars. Dad.']),
  m('mum', 'Về đến đầu làng thì nhắn, mẹ còn bắc cơm.', 'Text me when you get here.', 'Về tới đầu xóm thì nhắn, má còn bắc cơm.', 'Về tới đầu làng thì nhắn, mẹ còn bắc cơm.'),
]
const SNORING = m('ti', 'Cụ bảo cụ thức chờ bác. Cụ đang ngáy ạ.', 'Great-Gran says she’s waiting up for you. She’s snoring.', 'Bà cố nói bà cố thức chờ. Bà cố đang ngáy đó.', 'Cố nói cố thức chờ. Cố đang ngáy tề.')
const LAST: readonly Message[] = [
  m('mum', 'Bố con đang đi đổ rác hộ hàng xóm rồi.', 'Your father’s taking out the neighbours’ rubbish now.', 'Ba con đi đổ rác giùm hàng xóm luôn rồi.', 'Bố con đi đổ rác giùm hàng xóm rồi.'),
  SNORING,
  m('mum', 'Bố con đem cả chổi ra cổng rồi.', 'Your father has gone to sweep the road. All of it.', 'Ba con đem luôn cây chổi ra ngõ rồi.', 'Bố con đem cả chổi ra ngõ rồi.'),
  m('gran', 'Bà không ngủ. Bà nhắm mắt nghe xe thôi.', 'I’m not asleep. I’m listening for your bike.', 'Bà có ngủ đâu. Bà nhắm mắt nghe tiếng xe thôi.', 'Bà có ngủ mô. Bà nhắm mắt nghe tiếng xe thôi.'),
]

/** So many seconds of the year are left, and somebody at home has looked at the clock. */
export const HURRY: Readonly<Record<number, Message>> = {
  60: m('mum', 'Còn một phút nữa thôi. Con đến đâu rồi?', 'One minute left. Where are you?', 'Còn một phút nữa thôi. Con tới đâu rồi?', 'Còn một phút nữa thôi. Con tới mô rồi?'),
  30: m('ti', 'Nhanh lên bác ơi! Cả nhà ra cổng rồi!', 'Hurry! Everybody’s at the gate!', 'Lẹ lên! Cả nhà ra ngõ hết rồi!', 'Nhanh lên! Cả nhà ra ngõ hết rồi!'),
}
/** And now it is over, and you are still on the road. */
export const PAST = m('mum', 'Giao thừa rồi. Không sao, đi chậm thôi con. Cả nhà chờ.', 'It’s midnight. Never mind. Ride slowly. We’ll wait.', 'Giao thừa rồi. Hổng sao, chạy chậm thôi con. Cả nhà chờ.', 'Giao thừa rồi. Không can chi, chạy chậm thôi con. Cả nhà chờ.')

export interface Beat { x: number; message: Message; high: boolean; must: boolean }

/** The messages of one trip, in order. `home` is how many trips you have finished, and `heard` is what you know already when you set off. */
export function letters(home: number, heard: ReadonlySet<Message>): Beat[] {
  const post = ({ at, message, high, must }: Post): Beat => ({ x: whereabouts(at), message, high: !!high, must: !!must })
  if (!home) return RIDE.filter((p) => !heard.has(p.message)).map(post)
  const from = (home - 1) * LATER.length
  return [...LATER.map((at, i) => post({ at, message: POOL[(from + i) % POOL.length]! })), post({ at: [['village', 14]], message: LAST[(home - 1) % LAST.length]! })]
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
  const lan = l('Con nhà bà Lan!', 'Lan’s kid!', 'Con bà Lan kìa!')
  const load = goat ? l('Chở cả dê về kìa!', 'With a goat!', 'Chở nguyên con dê về kìa!', 'Chở cả dê về tề!') : l('Chở gì mà lắm thế!', 'Would you look at all that!', 'Chở gì mà nhiều dữ vậy!', 'Chở chi mà nhiều rứa!')
  const said = !home ? [l('Xe ai đấy?', 'Whose bike is that?', 'Xe ai vậy?', 'Xe ai rứa?'), lan, load]
    : home % 2 ? [lan, load, l('Về bao giờ thế? Bao giờ lại đi?', 'Back already? When are you leaving?', 'Về hồi nào đó? Chừng nào đi?', 'Về khi mô rứa? Khi mô đi?')]
    : [lan, load, l('Bao giờ cho làng ăn cỗ đấy?', 'So when is the wedding?', 'Chừng nào cho ăn đám cưới đây?', 'Khi mô cho ăn cưới đây?')]
  return said.map((line, i) => ({ x: LENGTH - 52.4 + 8 * i, line }))
}

// Home --------------------------------------------------------------------------------------------

/** What this whole road has asked of you, he says last. */
export const GATE: Record<string, Line> = {
  rubbish: l('Bố đi đổ rác.', 'Just taking out the rubbish.', 'Ba đi đổ rác thôi.', 'Bố đi đổ rác thôi.'),
  tired: l('Mệt không?', 'Tired?', 'Mệt không con?', 'Mệt không con?'),
  letgo: l('Nhả ga được rồi con.', 'You can let go now.'),
}
/** The fifth morning. In Vietnam nobody has ever left home with less than they came with. */
export const LEAVE = {
  rice: l('Gạo nhà đấy, mang vào mà ăn.', 'It’s our own rice. Take it.', 'Gạo nhà đó, đem theo mà ăn.', 'Gạo nhà đó, đem vô mà ăn.'),
  hen: l('Thêm con gà nữa.', 'And one more hen.'),
  eggs: l('Trứng để trên cùng, đừng làm vỡ đấy.', 'The eggs are on top. Don’t break them.', 'Hột gà để trên cùng, đừng có làm bể nghen.', 'Trứng để trên cùng, đừng làm bể nghe.'),
  when: l('Bao giờ con lại về?', 'When will you be back?', 'Chừng nào con về nữa?', 'Khi mô con lại về?'),
  tet: l('Tết ạ!', 'At Tết!', 'Dạ, Tết!', 'Dạ, Tết!'),
  // Nobody has asked him.
  bin: l('Bố tiện đường đi đổ rác thôi.', 'I was taking out the rubbish anyway.'),
} as const
/** Every year after that she has only one thing to say, and you are already riding. */
export const LEAVING = [
  l('Trứng vẫn để trên cùng đấy!', 'The eggs are on top again!', 'Hột gà cũng để trên cùng đó!', 'Trứng cũng để trên cùng đó!'),
  l('Mang vào mà ăn, trong ấy cái gì cũng đắt!', 'Take it! Everything costs too much down there.', 'Đem theo mà ăn, Sài Gòn cái gì cũng mắc!', 'Đem vô mà ăn, trong nớ cái chi cũng mắc!'),
  l('Tay lái còn treo được mà!', 'There’s still room on the handlebars!', 'Tay lái còn móc được mà!'),
  l('Đến nơi nhắn mẹ nhé!', 'Text me when you get there!', 'Tới nơi nhắn má nghen!', 'Tới nơi nhắn mẹ nghe!'),
] as const

export const SCENE = {
  signalled: l('Em xi nhan rồi còn gì!', 'What? I signalled.', 'Em có xi nhan mà!', 'Em có xi nhan mà!'),
  holes: l('Em chỉ ổ gà cho bác suốt cả đường đấy.', 'I was pointing out every pothole. The whole way.', 'Em chỉ ổ gà cho Hai suốt cả đường đó.', 'Em chỉ ổ gà cho suốt cả đường đó.'),
  behind: l('Không nhận ra em à?', 'You didn’t know your own sister?', 'Hổng nhận ra em hả?'),
  early: l('Năm nay bác về thế là sớm đấy.', 'You’re early. By your standards.', 'Năm nay Hai về vậy là sớm đó.', 'Năm ni về rứa là sớm đó.'),
  latest: l('Vừa kịp Tết. Tết sang năm.', 'Just in time for Tết. Next year’s.'),
  mother: l('Mẹ!', 'Mum!'),
  tall: l('Cao thế này rồi cơ à.', 'Look how tall you are.', 'Cao dữ vậy rồi hả con.', 'Cao chừng ni rồi à.'),
  taller: l('Lại cao nữa rồi.', 'Taller again.', 'Cao nữa rồi nè.'),
  // What all those clothes are for, in case somebody has been wondering since Saigon.
  night: l('Đêm rồi mà mẹ vẫn che nắng ạ?', 'Mum, all that is for the sun. It’s night.', 'Tối rồi mà má còn che nắng hả?', 'Tối rồi mà mẹ còn che nắng à?'),
  helmet: l('Sao con dê lại đội mũ bảo hiểm?', 'Why is the goat wearing a helmet?', 'Sao con dê đội nón bảo hiểm vậy?', 'Răng con dê lại đội mũ bảo hiểm?'),
  awake: l('Bà có ngủ đâu.', 'I wasn’t asleep.', undefined, 'Bà có ngủ mô.'),
  tear: l('Bóc đi con.', 'Go on, tear it off.', 'Xé đi con.', 'Xé đi con.'),
  ate: l('Nó ăn mất năm cũ rồi!', 'It ate the old year!', 'Nó ăn mất tiêu năm cũ rồi!', 'Hắn ăn mất năm cũ rồi!'),
  // For anybody who has wondered all the way why it is a goat.
  allowed: l('Kệ nó, năm nay năm Mùi mà.', 'It’s allowed. Year of the Goat.', undefined, 'Kệ hắn, năm ni năm Mùi mà.'),
  eaten: l('Ăn cơm chưa con?', 'Have you eaten?'),
  notYet: l('Chưa ạ!', 'Not yet!', 'Dạ chưa!', 'Dạ chưa!'),
  first: l('Dê xông đất. Đúng năm của nó.', 'The goat went in first. Well, it’s the Year of the Goat.'),
  firstAny: l('Dê xông đất đấy. Để xem.', 'The goat went in first. We’ll see.'),
  dog: l('Chó đến nhà thì sang.', 'A dog at the door means a rich year.'),
  lucky: l('Cụ mừng tuổi cháu.', 'Here. Lucky money.', 'Bà cố lì xì con nè.', 'Cố lì xì cháu.'),
  // Nobody in Vietnam has ever seen that money again.
  keep: l('Đưa đây bà giữ cho.', 'Give it to me. I’ll look after it.', 'Đưa đây ngoại giữ cho.'),
  smile: l('Cười lên nào!', 'Smile!', 'Cười lên coi!'),
  // It is long past midnight, and the table is still laid.
  kept: l('Cả nhà đã ai ăn đâu. Chờ con đấy.', 'Nobody has eaten yet. We waited for you.', 'Có ai ăn uống gì đâu. Chờ con đó.', 'Cả nhà đã ai ăn mô. Chờ con đó.'),
  sit: l('Vào mâm đi con, nguội hết bây giờ.', 'Come and sit. It’s getting cold.', 'Vô ăn đi con, nguội hết bây giờ.', 'Vô ăn đi con, nguội hết chừ.'),
} as const
type Kin = 'mum' | 'dad' | 'gran' | 'ti' | 'sister'
/** Who says it. The answer to Mum's question is yours: it is on a button, and nobody says it for you. */
export const SPEAKS: Record<Exclude<keyof typeof SCENE, 'notYet'>, Kin> = {
  signalled: 'sister', holes: 'sister', behind: 'sister', early: 'sister', latest: 'sister', tall: 'sister', taller: 'sister',
  mother: 'ti', night: 'ti', ate: 'ti', helmet: 'mum', eaten: 'mum', keep: 'mum', kept: 'mum', sit: 'mum', awake: 'gran', lucky: 'gran',
  tear: 'dad', allowed: 'dad', first: 'dad', firstAny: 'dad', dog: 'dad', smile: 'dad',
}
/** Everything that may be said this evening. */
export function tonight(home: readonly GiftId[], late: boolean): { who: Kin; vi: string }[] {
  const { about, hello, late: waited, last, many, some, few, none, noGoat, itWalked } = WORDS.vi.mum
  const n = home.length
  return [
    ...[late ? waited : hello, last, n >= 10 ? many : n >= 5 ? some : n ? few : none, ...(home.includes('goat') ? [] : [noGoat, itWalked]), ...home.map((id) => about[id])].map((vi) => ({ who: 'mum' as const, vi })),
    ...Object.entries(SPEAKS).map(([key, who]) => ({ who, vi: SCENE[key as keyof typeof SCENE].vi })),
  ]
}

/** What you are called from now on. Everybody gets a name, and it is the one they have earned. It is what people show their friends. */
export function rank({ packed, home, late, left, row, envelopes }: { packed: number; home: number; late: boolean; left: number; row: number; envelopes: number }): Line {
  if (!packed) return l('Về là quý rồi', 'Just coming home is enough')
  if (!home) return l('Thánh rơi đồ', 'Patron saint of lost luggage')
  if (late) return l('Vua giờ dây thun', 'King of “almost there”')
  if (home >= packed && packed >= 10) return l('Xe tải hai bánh', 'The two-wheeled truck')
  if (row >= 14) return l('Tay lái lụa', 'Smoothest hands on Highway 1')
  if (envelopes >= 0.75) return l('Thánh săn lì xì', 'Lucky money hunter')
  if (home < packed / 2) return l('Rải quà khắp nẻo', 'Gifts for the whole country')
  if (left > 40) return l('Nhanh hơn xe đò', 'Faster than the coach')
  if (home >= packed) return l('Giao hàng tận tâm', 'Not a scratch on it')
  return l('Chậm mà chắc', 'Slow, but home')
}

/** Your sister had something of yours under her seat. */
export const found = (place: PlaceId): Line => (place === 'village'
  ? l('Vừa nãy bác đánh rơi này.', 'You dropped this. Five minutes ago.', 'Hồi nãy Hai làm rớt nè.', 'Hồi nãy làm rớt đây nè.')
  : l(`${WORDS.vi.places[place]}. Bác đánh rơi này.`, `You dropped this in ${WORDS.en.places[place]}.`, `${WORDS.vi.places[place]}. Hai làm rớt nè.`, `${WORDS.vi.places[place]}. Làm rớt đây nè.`))
export const FRIDGE = l('Tủ lạnh mà cũng đánh rơi được.', 'How do you even drop a fridge?', 'Tủ lạnh mà cũng làm rớt được.', 'Tủ lạnh mà cũng làm rớt được.')
