import { COMPANIES, COMPANY_FILES, type CompanyId } from './cast/index.ts'
import { LANDS, LAND_FILES } from './lands/index.ts'
import type { Scenery } from './sim/road.ts'

/** A line that has gone dead says neither yes nor no. Whatever comes too late is still welcome, but the next one may go ahead. */
export const patience = (seconds: number): Promise<never> => new Promise((_, no) => setTimeout(no, seconds * 1000))

/** One after the other. On a train the connection comes and goes, so whatever did not come is asked for again. */
async function fetchAll(queue: (() => Promise<void>)[]): Promise<void> {
  for (let wait = 1; queue.length && wait < 200; wait *= 2) {
    const missing: typeof queue = []
    for (const bring of queue) await Promise.race([bring(), patience(15)]).catch(() => missing.push(bring))
    queue = missing
    if (queue.length) await new Promise((done) => setTimeout(done, wait * 1000))
  }
}

/**
 * The first picture shows one street, and nobody in it. Everything else comes in files of its own while you read and pack,
 * in the order in which you will meet it. Whatever is late is mist until it is there.
 */
export async function arrive(): Promise<void> {
  await Promise.all([
    fetchAll((Object.keys(LAND_FILES) as Scenery[]).map((id) => async () => { LANDS[id] = (await LAND_FILES[id]!()).land })),
    fetchAll((Object.keys(COMPANY_FILES) as CompanyId[]).map((id) => async () => { COMPANIES[id] = await COMPANY_FILES[id]() })),
  ])
}
