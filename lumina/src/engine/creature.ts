import type {
  Appearance,
  Creature,
  ElementId,
  Inventory,
  MoodId,
  StageId,
  Stats,
  Traits,
  VoiceId,
} from '../types'
import {
  BODY_IDS,
  ELEMENT_HUE,
  NAME_STEMS,
  NAME_TAILS,
  ORIGINS,
  PERSONALITY_SEEDS,
  QUIRKS,
  SPECIES,
  STAGE_XP,
} from './catalog'
import { clamp, createRng, type Rng } from './rng'

const ELEMENTS: ElementId[] = [
  'fire',
  'water',
  'volt',
  'bloom',
  'sky',
  'shade',
  'star',
  'void',
]

const VOICES: VoiceId[] = [
  'terse',
  'poetic',
  'polite',
  'casual',
  'archaic',
  'glitched',
]

export function emptyInventory(): Inventory {
  return {
    corefood: 6,
    starcandy: 1,
    verse: 1,
    coil: 0,
    cocoon: 1,
  }
}

export function moodOf(creature: Creature): MoodId {
  if (creature.sleepTicks > 0) return 'asleep'
  if (creature.needs.satiety < 22) return 'hungry'
  if (creature.needs.energy < 18) return 'tired'
  if (creature.needs.mood < 22) return 'upset'
  if (creature.needs.bond < 25) return 'lonely'
  if (creature.traits.curiosity > 70 && creature.needs.mood > 55) return 'curious'
  if (creature.needs.mood > 86 && creature.needs.bond > 50) return 'ecstatic'
  if (creature.needs.mood > 62) return 'happy'
  return 'calm'
}

export function stageForXp(xp: number): StageId {
  if (xp >= STAGE_XP.transcend) return 'transcend'
  if (xp >= STAGE_XP.awake) return 'awake'
  if (xp >= STAGE_XP.bloom) return 'bloom'
  if (xp >= STAGE_XP.spark) return 'spark'
  return 'egg'
}

export function dominantTrait(traits: Traits): keyof Traits {
  return (Object.entries(traits) as [keyof Traits, number][]).sort(
    (a, b) => b[1] - a[1],
  )[0]![0]
}

function rollTraits(rng: Rng): Traits {
  const raw = {
    curiosity: rng.int(25, 90),
    courage: rng.int(20, 88),
    kindness: rng.int(20, 90),
    mischief: rng.int(10, 85),
    diligence: rng.int(15, 90),
    chaos: rng.int(8, 80),
  }
  const bump = rng.pick(Object.keys(raw) as (keyof Traits)[])
  raw[bump] = clamp(raw[bump] + rng.int(8, 20))
  return raw
}

function rollStats(rng: Rng, traits: Traits, element: ElementId): Stats {
  const bonus: Record<ElementId, Partial<Stats>> = {
    fire: { force: 3, vitality: 1 },
    water: { ward: 3, empathy: 1 },
    volt: { agility: 3, intellect: 1 },
    bloom: { vitality: 3, empathy: 1 },
    sky: { agility: 2, intellect: 2 },
    shade: { ward: 2, force: 2 },
    star: { intellect: 3, empathy: 1 },
    void: { intellect: 2, ward: 2 },
  }
  const b = bonus[element]
  return {
    vitality: 8 + Math.round(traits.courage / 20) + (b.vitality ?? 0) + rng.int(0, 3),
    force: 6 + Math.round(traits.courage / 22) + (b.force ?? 0) + rng.int(0, 3),
    ward: 6 + Math.round(traits.diligence / 22) + (b.ward ?? 0) + rng.int(0, 3),
    agility: 6 + Math.round(traits.mischief / 22) + (b.agility ?? 0) + rng.int(0, 3),
    intellect: 7 + Math.round(traits.curiosity / 18) + (b.intellect ?? 0) + rng.int(0, 3),
    empathy: 7 + Math.round(traits.kindness / 18) + (b.empathy ?? 0) + rng.int(0, 3),
  }
}

function rollAppearance(rng: Rng, element: ElementId, traits: Traits): Appearance {
  return {
    body: rng.pick(BODY_IDS),
    hue: (ELEMENT_HUE[element] + rng.int(-18, 18) + 360) % 360,
    sat: 48 + Math.round(traits.chaos / 4) + rng.int(-8, 10),
    light: 52 + Math.round(traits.kindness / 8) + rng.int(-6, 8),
    eyes: rng.int(0, 4),
    rings: rng.int(1, 3) + (traits.curiosity > 70 ? 1 : 0),
    tendrils: rng.int(0, 5),
    spots: rng.int(2, 8),
    asymmetry: rng.float(0, 0.35),
  }
}

function makeName(rng: Rng): string {
  const stem = rng.pick(NAME_STEMS)
  const tail = rng.pick(NAME_TAILS)
  const name = `${stem}${tail}`
  return name.length > 1 ? name : `${stem}ン`
}

function cleanProse(text: string): string {
  return text.replace(/\s+/g, ' ').trim()
}

export function hatchLocal(seed: number, now = 0): Creature {
  const rng = createRng(seed)
  const element = rng.pick(ELEMENTS)
  const traits = rollTraits(rng)
  const voice = rng.weighted(
    VOICES.map((v) => ({
      item: v,
      weight:
        v === 'poetic' && traits.chaos > 50
          ? 3
          : v === 'glitched' && traits.chaos > 65
            ? 3
            : v === 'polite' && traits.kindness > 60
              ? 3
              : v === 'terse' && traits.diligence > 60
                ? 2
                : 1,
    })),
  )
  const name = makeName(rng)
  const species = rng.pick(SPECIES)
  const origin = cleanProse(rng.pick(ORIGINS))
  const personality = cleanProse(rng.pick(PERSONALITY_SEEDS))
  const quirk = rng.pick(QUIRKS)

  return {
    id: rng.id('core-'),
    seed,
    name,
    species,
    element,
    stage: 'spark',
    voice,
    personality,
    origin,
    quirk,
    soul: `${personality} ${quirk}。${origin}`,
    traits,
    stats: rollStats(rng, traits, element),
    needs: { satiety: rng.int(62, 88), energy: rng.int(58, 90), mood: rng.int(55, 86), bond: rng.int(18, 40) },
    appearance: rollAppearance(rng, element, traits),
    xp: STAGE_XP.spark + rng.int(0, 12),
    level: 1,
    memories: [
      {
        id: rng.id('mem-'),
        at: now,
        kind: 'event',
        text: `孵化した。最初に覚えた温度は、槽の内側の静かな熱だった。`,
        weight: 3,
      },
    ],
    sleepTicks: 0,
    adventuring: 0,
    bornAt: now,
    evolvedAt: now,
  }
}

export function applyHatchOverride(
  creature: Creature,
  override: Partial<Pick<Creature, 'name' | 'species' | 'element' | 'personality' | 'origin' | 'quirk' | 'voice'>>,
): Creature {
  const next = { ...creature, ...override }
  if (override.element && override.element !== creature.element) {
    next.appearance = {
      ...next.appearance,
      hue: (ELEMENT_HUE[override.element] + (creature.seed % 17) - 8 + 360) % 360,
    }
  }
  next.soul = `${next.personality} ${next.quirk}。${next.origin}`
  return next
}

export function addMemory(creature: Creature, memory: Creature['memories'][number]): Creature {
  const memories = [...creature.memories, memory].slice(-28)
  return { ...creature, memories }
}

export function evolveIfNeeded(creature: Creature, rng: Rng, at: number): { creature: Creature; evolved: boolean; blurb: string | null } {
  const stage = stageForXp(creature.xp)
  if (stage === creature.stage) return { creature, evolved: false, blurb: null }

  const appearance: Appearance = {
    ...creature.appearance,
    rings: Math.min(5, creature.appearance.rings + 1),
    tendrils: Math.min(8, creature.appearance.tendrils + (rng.chance(0.5) ? 1 : 0)),
    light: clamp(creature.appearance.light + 6, 30, 85),
    sat: clamp(creature.appearance.sat + 4, 30, 90),
  }
  const stats: Stats = {
    vitality: creature.stats.vitality + rng.int(1, 3),
    force: creature.stats.force + rng.int(1, 3),
    ward: creature.stats.ward + rng.int(1, 3),
    agility: creature.stats.agility + rng.int(1, 3),
    intellect: creature.stats.intellect + rng.int(1, 3),
    empathy: creature.stats.empathy + rng.int(1, 2),
  }
  const soulExtra =
    stage === 'bloom'
      ? '輪郭がことばを覚え、影が少し遅れてついてくるようになった。'
      : stage === 'awake'
        ? '内側の核が問いを持ち、世界を一方的に受け取らなくなった。'
        : '名づけられない層が開き、沈黙自体が器官になった。'
  const blurb = `${creature.name} は ${stageLabelSafe(stage)} へ進化した。${soulExtra}`
  const mem: Creature['memories'][number] = {
    id: rng.id('mem-'),
    at,
    kind: 'evolve',
    text: blurb,
    weight: 5,
  }
  return {
    evolved: true,
    blurb,
    creature: {
      ...creature,
      stage,
      appearance,
      stats,
      level: creature.level + 1,
      soul: `${creature.soul} ${soulExtra}`,
      evolvedAt: at,
      memories: [...creature.memories, mem].slice(-28),
    },
  }
}

function stageLabelSafe(stage: StageId): string {
  const map: Record<StageId, string> = {
    egg: '卵核',
    spark: '幼核',
    bloom: '成長核',
    awake: '覚醒核',
    transcend: '超核',
  }
  return map[stage]
}

export function powerScore(stats: Stats): number {
  return (
    stats.vitality * 1.1 +
    stats.force * 1.2 +
    stats.ward * 1.1 +
    stats.agility * 1.05 +
    stats.intellect * 1.15 +
    stats.empathy * 0.7
  )
}

export function rememberRecent(creature: Creature, n = 5): string {
  return creature.memories
    .slice(-n)
    .map((m) => m.text)
    .join(' / ')
}
