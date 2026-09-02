export type Rng = {
  next: () => number
  int: (min: number, max: number) => number
  float: (min: number, max: number) => number
  chance: (p: number) => boolean
  pick: <T>(items: readonly T[]) => T
  weighted: <T>(items: readonly { item: T; weight: number }[]) => T
  shuffle: <T>(items: readonly T[]) => T[]
  id: (prefix?: string) => string
}

function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function createRng(seed: number): Rng {
  const next = mulberry32(seed || 1)
  const rng: Rng = {
    next,
    int(min, max) {
      return Math.floor(next() * (max - min + 1)) + min
    },
    float(min, max) {
      return min + next() * (max - min)
    },
    chance(p) {
      return next() < p
    },
    pick(items) {
      return items[Math.floor(next() * items.length)] as (typeof items)[number]
    },
    weighted(items) {
      const total = items.reduce((s, x) => s + x.weight, 0)
      let roll = next() * total
      for (const row of items) {
        roll -= row.weight
        if (roll <= 0) return row.item
      }
      return items[items.length - 1]!.item
    },
    shuffle(items) {
      const copy = [...items]
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1))
        const tmp = copy[i]!
        copy[i] = copy[j]!
        copy[j] = tmp
      }
      return copy
    },
    id(prefix = '') {
      const n = Math.floor(next() * 1e9).toString(36)
      const m = Math.floor(next() * 1e9).toString(36)
      return `${prefix}${n}${m}`
    },
  }
  return rng
}

export function randomSeed(): number {
  return (Math.floor(Math.random() * 0x7fffffff) ^ Date.now()) >>> 0
}

export function clamp(n: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, n))
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}
