import { Vec2 } from 'planck'
import { describe, expect, it } from 'vitest'
import { play } from '../scripts/bots.ts'
import { goodSpot } from '../src/sim/spot.ts'
import { GIFTS, GIFT_IDS, TRIP_GIFTS, giftQueue, type GiftId } from '../src/sim/gifts.ts'
import { plan } from '../src/sim/meetings.ts'
import { EDGE, LENGTH, PLACES, buildRoad, hourAt, kmLeft, placeAt } from '../src/sim/road.ts'
import { postsOf } from '../src/scene.ts'
import { daySeed } from '../src/sim/rng.ts'
import { DT, MIDNIGHT, Trip } from '../src/sim/trip.ts'
import { SEEDS } from './trips.ts'

describe('gifts', () => {
  it('gives every gift parts that add up to its whole weight', () => {
    for (const id of GIFT_IDS) expect(GIFTS[id].parts.reduce((sum, p) => sum + p.share, 0), id).toBeCloseTo(1)
  })

  it('queues different gifts, always with the goat, and starts with something flat', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const q = giftQueue(seed)
      expect(q).toHaveLength(TRIP_GIFTS)
      expect(new Set(q).size).toBe(TRIP_GIFTS)
      expect(q).toContain('goat')
      expect(['blanket', 'rice', 'suitcase']).toContain(q[0])
    }
  })
})

describe('road', () => {
  it('covers the whole way without gaps between places', () => {
    PLACES.slice(1).forEach((p, i) => expect(p.from).toBe(PLACES[i]!.to))
  })

  it('counts the kilometres down to nothing', () => {
    let last = Infinity
    for (let x = 0; x <= LENGTH; x += 5) {
      expect(kmLeft(x)).toBeLessThanOrEqual(last)
      last = kmLeft(x)
    }
    expect(kmLeft(0)).toBe(1700)
    expect(kmLeft(LENGTH)).toBe(0)
  })

  it('never turns the clock back, and gets there on the last evening of the year', () => {
    for (let x = 0; x < LENGTH; x += 1) expect(hourAt(x + 1)).toBeGreaterThanOrEqual(hourAt(x))
    expect(hourAt(LENGTH)).toBeGreaterThan(MIDNIGHT - 3)
    expect(hourAt(LENGTH)).toBeLessThan(MIDNIGHT - 0.5)
  })

  it('leaves room to pull away and to stop at the gate, and one thing at a time to think about', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const { hazards } = buildRoad(seed)
      for (const h of hazards) {
        expect(h.x).toBeGreaterThan(20)
        expect(h.x).toBeLessThan(LENGTH - 14)
      }
      hazards.slice(1).forEach((h, i) => expect(h.x - hazards[i]!.x, `${hazards[i]!.kind} and ${h.kind} on trip ${seed}`).toBeGreaterThan(13))
    }
  })

  it('warns of everything in time, of one thing after the other, and never with one post in front of another', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const road = buildRoad(seed)
      const posts = postsOf(road)
      const signs = posts.filter((p) => p.sign)
      expect(signs).toHaveLength(road.hazards.length)
      road.hazards.forEach((h, i) => {
        const what = `${h.kind} in ${placeAt(h.x).id} on trip ${seed}`
        expect(signs[i]!.sign, what).toBe(h.kind)
        // At full speed the brakes of a sleepy finger need some five metres down to the speed of a careful rider.
        expect(h.x - EDGE[h.kind] - signs[i]!.x, what).toBeGreaterThan(5.4)
        const before = road.hazards[i - 1]
        if (before) expect(signs[i]!.x - before.x - EDGE[before.kind], what).toBeGreaterThan(1.49)
      })
      for (const [i, p] of posts.entries()) for (const q of posts.slice(i + 1)) expect(Math.abs(p.x - q.x), `trip ${seed}`).toBeGreaterThan(1.4)
    }
  })

  it('has a hole for the ninja to point at, twice', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const road = buildRoad(seed)
      const met = plan(road).filter((m) => m.who === 'ninja' && m.aim)
      expect(met).toHaveLength(2)
      for (const m of met) expect(road.hazards.find((h) => h.x === m.aim)?.kind).toBe('hole')
      expect(met.map((m) => placeAt(m.aim).id)).toEqual(['city', 'cape'])
    }
  })
})

describe('trip', () => {
  it('has one trip a day, the same for everyone', () => {
    expect(daySeed(new Date(2027, 1, 5))).toBe(20270205)
    const [a, b] = [new Trip(20270205), new Trip(20270205)]
    expect(a.queue).toEqual(b.queue)
    expect(a.road.points).toEqual(b.road.points)
  })

  it('plays out the same way twice', () => {
    expect(play(7, 'careful', 'person')).toEqual(play(7, 'careful', 'person'))
  })

  it('never lets the bike tip over, however it is packed and ridden', () => {
    for (const seed of SEEDS) {
      const o = play(seed, 'careless', 'flat out')
      expect(o.stuck).toBe(false)
      expect(o.tilt).toBeLessThan(0.8)
    }
  })

  it('gets going again wherever it stops on a plank bridge, however heavy the load', () => {
    // A real one: twelve gifts, both wheels down between the planks. Metres from the middle of the bike, and degrees.
    const LOAD: [GiftId, number, number, number][] = [
      ['suitcase', -1.08, 0.88, -5], ['kumquat', -0.41, 1.16, 0], ['goat', -1.12, 1.52, 0], ['banhchung', -1.2, 1.97, -3],
      ['blanket', -1.63, 2.23, 74], ['teddy', -0.57, 2.26, 126], ['fan', -0.97, 2.66, -16], ['stools', -0.01, 1.89, 45],
      ['fridge', 0.38, 2.26, 34], ['melon', 0.53, 1.11, 0], ['rice', 0.97, 1.41, -20], ['speaker', 1.13, 0.88, 68],
    ]
    const bridge = buildRoad(20261228).hazards.findLast((h) => h.kind === 'planks')!
    for (let x = bridge.x - 5; x < bridge.x + 5; x += 0.25) {
      const trip = new Trip(20261228)
      trip.go()
      const lift = trip.road.y(x) - trip.road.y(trip.x) + 0.05
      const far = x - trip.x
      for (const b of [trip.chassis, trip.rear, trip.front]) b.setTransform(Vec2.add(b.getPosition(), new Vec2(far, lift)), 0)
      const { x: cx, y: cy } = trip.chassis.getPosition()
      for (const [id, dx, dy, turn] of LOAD) trip['knot'](trip['place'](id, new Vec2(cx + dx, cy + dy), (turn * Math.PI) / 180, 'loose'))
      trip['weigh']()
      for (let t = 0; t < 1; t += DT) trip.step()
      const from = trip.x
      // Someone who keeps letting go, so every push starts from nothing.
      for (let t = 0; t < 8; t += DT) {
        trip.gas = t % 0.5 < 0.15
        trip.step()
      }
      expect(trip.x - from, `from ${x.toFixed(1)} m`).toBeGreaterThan(3)
    }
  })

  const run = (trip: Trip, seconds: number): void => {
    for (let t = 0; t < seconds; t += DT) trip.step()
  }

  it('brings back whatever you have lost if you stop for it, one thing after another, and nothing twice', () => {
    const trip = new Trip(11)
    run(trip, 0.5)
    for (let n = 0; n < 7; n++) {
      const { x, turns } = goodSpot(trip)
      trip.drop(x, turns)
      run(trip, 0.9)
    }
    trip.go()
    while (trip.x < 72) {
      trip.gas = trip.speed < 5
      trip.step()
    }
    const all = (): GiftId[] => trip.aboard.map((g) => g.id).sort()
    const before = all()
    // More than strangers would ever bring by themselves.
    for (const g of trip.aboard.slice(-4)) g.body.setTransform(new Vec2(trip.x - 5, trip.road.y(trip.x - 5) + 0.6), 0)
    trip.gas = false
    trip.step()
    expect(trip.aboard).toHaveLength(before.length - 4)
    trip.drain()
    run(trip, 30)
    const events = trip.drain()
    expect(events.filter((e) => e.kind === 'helper' && e.asked).length).toBeGreaterThanOrEqual(3)
    expect(events.filter((e) => e.kind === 'returned')).toHaveLength(4)
    expect(all()).toEqual(before)
    expect(trip.owed).toBe(false)
  })

  it('leaves on the road what lies there until they come past, and then it is on their bike', () => {
    const trip = new Trip(11)
    run(trip, 0.5)
    for (let n = 0; n < 3; n++) {
      const { x, turns } = goodSpot(trip)
      trip.drop(x, turns)
      run(trip, 0.9)
    }
    trip.go()
    while (trip.x < 72) {
      trip.gas = trip.speed < 5
      trip.step()
    }
    trip.gas = false
    run(trip, 4)
    const lost = trip.aboard.at(-1)!
    lost.body.setTransform(new Vec2(trip.x - 3, trip.road.y(trip.x - 3) + 0.6), 0)
    let [lay, taken] = [false, false]
    for (let t = 0; t < 12 && !taken; t += DT) {
      trip.step()
      const h = trip.helper
      if (!h) continue
      expect(h.id).toBe(lost.id)
      if (h.lying) lay = !h.lying.gone && trip.x + h.ahead <= h.lying.body.getPosition().x + 0.1
      else taken = lost.gone && !h.tossed
    }
    expect([lay, taken]).toEqual([true, true])
  })

  it('has a word for whoever takes a bump gently, and none for anybody else', () => {
    const rides = (fast: boolean): number => {
      const trip = new Trip(5)
      trip.go()
      let words = 0
      while (trip.phase === 'ride') {
        const near = trip.road.hazards.some((h) => h.x - EDGE[h.kind] - trip.x < 17 && h.x + EDGE[h.kind] + 0.7 > trip.x)
        trip.gas = trip.speed < (near && !fast ? 1.7 : 9)
        trip.step()
        for (const e of trip.drain()) if (e.kind === 'smooth') words++
      }
      return words
    }
    // Melons are to be hopped over. There is no gentle way to ride through somebody's stall.
    const obstacles = buildRoad(5).hazards.filter((h) => h.safe && h.kind !== 'melons').length
    // Downhill nobody is slow.
    expect(rides(false)).toBeGreaterThanOrEqual(obstacles - 2)
    // Behind the woman who signals even the hastiest have to brake.
    expect(rides(true)).toBeLessThanOrEqual(3)
  })

  it('goes home without any gifts too', () => {
    const o = play(3, 'careful', 'careful', 0)
    expect(o.packed).toBe(0)
    expect(o.home).toBe(0)
    expect(o.stuck).toBe(false)
  })

  it('waits for someone who stands still: midnight rings once at most, dawn never comes, and home is still there', () => {
    const trip = new Trip(7)
    trip.go()
    let midnights = 0
    for (let t = 0; trip.phase === 'ride' && t < 520; t += DT) {
      trip.gas = t > 250
      trip.step()
      midnights += trip.drain().filter((e) => e.kind === 'midnight').length
      if (t < 250) expect(trip.speed).toBeLessThan(0.1)
    }
    expect(trip.phase).toBe('home')
    expect(midnights).toBeLessThanOrEqual(1)
    expect(trip.clock).toBeLessThan(MIDNIGHT + 5)
  })
})
