// Every gift a careful rider loses: node scripts/where.ts <first seed> <last seed>
import { play } from './bots.ts'
const [from, to] = [Number(process.argv[2] ?? 1), Number(process.argv[3] ?? 6)]
for (let seed = from; seed <= to; seed++) {
  const o = play(seed, 'careful', 'careful')
  console.log(`seed ${seed}: packed ${o.packed}, home ${o.home}`)
  for (const l of o.losses) console.log('   ' + l)
}
