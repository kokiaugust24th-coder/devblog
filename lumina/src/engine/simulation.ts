import type {
  ActionId,
  Creature,
  Inventory,
  ItemId,
  JournalEntry,
  LogEntry,
  PolicyId,
  SimSnapshot,
  TickResult,
} from '../types'
import { ACTION_LABEL, ITEM_LABEL, TICK_MINUTES, dayNight } from './catalog'
import { addMemory, evolveIfNeeded } from './creature'
import { adventureTale, dailyJournal, innerThought, narrateAction } from './narrator'
import { clamp, createRng, type Rng } from './rng'

function log(rng: Rng, at: number, kind: LogEntry['kind'], text: string): LogEntry {
  return { id: rng.id('log-'), at, kind, text }
}

function consumeItem(inv: Inventory, id: ItemId, n = 1): Inventory {
  return { ...inv, [id]: Math.max(0, (inv[id] ?? 0) - n) }
}

function gainItem(inv: Inventory, id: ItemId, n = 1): Inventory {
  return { ...inv, [id]: (inv[id] ?? 0) + n }
}

function bumpNeed(creature: Creature, key: keyof Creature['needs'], delta: number): Creature {
  return {
    ...creature,
    needs: { ...creature.needs, [key]: clamp(Math.round((creature.needs[key] + delta) * 10) / 10) },
  }
}

function bumpStat(creature: Creature, key: keyof Creature['stats'], delta: number): Creature {
  return {
    ...creature,
    stats: { ...creature.stats, [key]: Math.max(1, creature.stats[key] + Math.round(delta)) },
  }
}

export function decideAction(creature: Creature, policy: PolicyId, inventory: Inventory, rng: Rng): ActionId {
  if (creature.adventuring > 0) return 'ponder'
  if (creature.sleepTicks > 0) return 'sleep'
  if (creature.needs.satiety < 36) return inventory.corefood > 0 || inventory.starcandy > 0 ? 'eat' : 'forage'
  if (creature.needs.energy < 16) return 'sleep'
  if (creature.needs.mood < 22 && policy !== 'train') return 'play'

  const weights: { item: ActionId; weight: number }[] = [
    { item: 'ponder', weight: 1 + creature.traits.curiosity / 40 },
    { item: 'play', weight: 0.6 + creature.traits.mischief / 50 },
    { item: 'social', weight: 0.5 + creature.traits.kindness / 45 },
    { item: 'train', weight: 0.5 + creature.traits.diligence / 40 + creature.traits.courage / 80 },
    { item: 'study', weight: 0.5 + creature.traits.curiosity / 35 },
    { item: 'adventure', weight: 0.35 + creature.traits.courage / 50 + creature.traits.chaos / 70 },
    { item: 'sleep', weight: creature.needs.energy < 40 ? 1.2 : 0.25 },
    { item: 'eat', weight: creature.needs.satiety < 55 ? 0.8 : 0.15 },
    { item: 'forage', weight: 0.2 },
  ]

  if (policy === 'train') {
    for (const w of weights) if (w.item === 'train') w.weight *= 3.4
  } else if (policy === 'study') {
    for (const w of weights) if (w.item === 'study' || w.item === 'ponder' || w.item === 'adventure') w.weight *= 2.4
  } else if (policy === 'social') {
    for (const w of weights) if (w.item === 'social' || w.item === 'play') w.weight *= 2.8
  } else if (policy === 'rest') {
    for (const w of weights) if (w.item === 'sleep' || w.item === 'ponder' || w.item === 'play') w.weight *= 2.6
  }

  if (creature.needs.energy < 35) {
    for (const w of weights) if (w.item === 'adventure' || w.item === 'train') w.weight *= 0.25
  }

  return rng.weighted(weights)
}

export function resolveAction(
  snapshot: SimSnapshot,
  action: ActionId,
  rng: Rng,
  source: 'auto' | 'care',
): { snapshot: SimSnapshot; logs: LogEntry[]; journal: JournalEntry | null } {
  const at = snapshot.gameMinutes
  let { creature, inventory } = snapshot
  const logs: LogEntry[] = []
  let journal: JournalEntry | null = null
  const care = source === 'care' ? 1 : 0.65
  const label = ACTION_LABEL[action]

  if (action !== 'sleep') creature = { ...creature, sleepTicks: 0 }

  switch (action) {
    case 'eat': {
      if (inventory.starcandy > 0 && (creature.needs.mood < 50 || rng.chance(0.3))) {
        inventory = consumeItem(inventory, 'starcandy')
        creature = bumpNeed(bumpNeed(creature, 'satiety', 28 * care), 'mood', 18 * care)
        logs.push(log(rng, at, source === 'care' ? 'care' : 'act', narrateAction(creature, label, `${ITEM_LABEL.starcandy} を溶かし、核が甘く鳴った。`, rng)))
      } else if (inventory.corefood > 0) {
        inventory = consumeItem(inventory, 'corefood')
        creature = bumpNeed(creature, 'satiety', 36 * care)
        logs.push(log(rng, at, source === 'care' ? 'care' : 'act', narrateAction(creature, label, `${ITEM_LABEL.corefood} を取り込み、空洞が塞がった。`, rng)))
      } else {
        creature = bumpNeed(creature, 'satiety', 10)
        logs.push(log(rng, at, 'act', narrateAction(creature, label, '貯蔵が空だったので光の屑を嘗めた。', rng)))
      }
      break
    }
    case 'forage': {
      creature = bumpNeed(bumpNeed(creature, 'energy', -6), 'satiety', 8)
      if (rng.chance(0.45)) {
        const found = rng.pick(['corefood', 'verse', 'starcandy'] as ItemId[])
        inventory = gainItem(inventory, found)
        logs.push(log(rng, at, 'event', `${creature.name} は採取で ${ITEM_LABEL[found]} を見つけた。`))
      } else {
        logs.push(log(rng, at, 'act', narrateAction(creature, label, '通路の静電気を掬ったが、実体は少なかった。', rng)))
      }
      creature = { ...creature, xp: creature.xp + 2 }
      break
    }
    case 'sleep': {
      if (source === 'care') {
        if (inventory.cocoon > 0 && creature.needs.energy < 40) inventory = consumeItem(inventory, 'cocoon')
        creature = {
          ...bumpNeed(bumpNeed(creature, 'energy', 42), 'mood', 10),
          sleepTicks: 0,
        }
        logs.push(log(rng, at, 'care', narrateAction(creature, label, '休息して核温が戻った。目は開いたまま。', rng)))
        break
      }
      const deep = creature.needs.energy < 20
      creature = {
        ...bumpNeed(bumpNeed(creature, 'energy', deep ? 22 : 14), 'mood', deep ? 6 : 3),
        sleepTicks: deep ? 2 : 1,
      }
      logs.push(log(rng, at, 'act', narrateAction(creature, label, '回路を閉じ、短い休眠に入った。', rng)))
      break
    }
    case 'play': {
      creature = bumpNeed(bumpNeed(bumpNeed(creature, 'mood', 16 * care), 'energy', -7), 'bond', 4 * (care + 0.2))
      creature = bumpStat(creature, 'agility', rng.chance(0.35) ? 1 : 0)
      creature = { ...creature, xp: creature.xp + 4 }
      logs.push(log(rng, at, source === 'care' ? 'care' : 'act', narrateAction(creature, label, '光の輪を追い、核が弾んだ。', rng)))
      break
    }
    case 'train': {
      const coil = inventory.coil > 0 && (source === 'care' || rng.chance(0.2))
      if (coil && source === 'care') inventory = consumeItem(inventory, 'coil')
      const gain = coil ? 2 : 1
      creature = bumpStat(creature, rng.pick(['force', 'ward', 'agility'] as const), source === 'care' ? gain : rng.chance(0.7) ? gain : 0)
      creature = bumpNeed(bumpNeed(creature, 'energy', -11), 'mood', -3)
      creature = { ...creature, xp: creature.xp + Math.round(10 * care) + (coil ? 4 : 0) }
      logs.push(log(rng, at, source === 'care' ? 'care' : 'act', narrateAction(creature, label, coil ? '雷のコイルが筋肉ではない層を焼いた。' : '反復。核の密度がわずかに上がった。', rng)))
      break
    }
    case 'study': {
      const verse = inventory.verse > 0 && source === 'care'
      if (verse) {
        inventory = consumeItem(inventory, 'verse')
        creature = bumpNeed(creature, 'mood', 8)
      }
      creature = bumpStat(creature, 'intellect', verse ? 2 : rng.chance(0.5) ? 1 : 0)
      creature = bumpNeed(creature, 'energy', -7)
      creature = { ...creature, xp: creature.xp + Math.round(9 * care) + (verse ? 3 : 0) }
      logs.push(log(rng, at, source === 'care' ? 'care' : 'act', narrateAction(creature, label, verse ? '詩の断片を分解し、意味の芯だけ残した。' : '未定義の語彙を核に沈めた。', rng)))
      break
    }
    case 'ponder': {
      creature = bumpNeed(creature, 'mood', 5)
      creature = { ...creature, xp: creature.xp + 3 }
      logs.push(log(rng, at, 'thought', innerThought(creature, rng)))
      break
    }
    case 'social': {
      creature = bumpNeed(bumpNeed(creature, 'bond', 6 * care), 'mood', 7)
      creature = bumpStat(creature, 'empathy', rng.chance(0.4) ? 1 : 0)
      creature = { ...creature, xp: creature.xp + 5 }
      logs.push(log(rng, at, source === 'care' ? 'care' : 'act', narrateAction(creature, label, source === 'care' ? 'あなたの声の間隔を学習した。' : '架空の友と、短い沈黙を分けた。', rng)))
      break
    }
    case 'adventure': {
      if (creature.needs.energy < 28) {
        logs.push(log(rng, at, 'sys', `${creature.name} は遠征したかったが、活力が足りない。`))
        break
      }
      const tale = adventureTale(creature, rng)
      creature = bumpNeed(bumpNeed(creature, 'energy', -18), 'satiety', -8)
      const statKey = rng.pick(['intellect', 'force', 'agility', 'empathy'] as const)
      creature = bumpStat(creature, statKey, 1)
      creature = { ...creature, xp: creature.xp + 16, adventuring: 0 }
      const loot = rng.pick(['corefood', 'verse', 'starcandy', 'coil', 'cocoon'] as ItemId[])
      inventory = gainItem(inventory, loot, rng.int(1, 2))
      creature = addMemory(creature, {
        id: rng.id('mem-'),
        at,
        kind: 'adventure',
        text: tale.body,
        weight: 4,
      })
      logs.push(log(rng, at, 'event', `遠征『${tale.title}』: ${tale.hook}。報酬 ${ITEM_LABEL[loot]}。`))
      journal = { id: rng.id('j-'), day: dayNight(at).day, title: tale.title, body: tale.body }
      break
    }
  }

  if (source === 'care') creature = bumpNeed(creature, 'bond', 3)

  return { snapshot: { ...snapshot, creature, inventory }, logs, journal }
}

function decay(creature: Creature, rng: Rng): Creature {
  const sleeping = creature.sleepTicks > 0
  let next = creature
  next = bumpNeed(next, 'satiety', sleeping ? -1.2 : -2.4)
  next = bumpNeed(next, 'energy', sleeping ? 3.5 : -2.1)
  next = bumpNeed(next, 'mood', next.needs.satiety < 30 ? -2.2 : rng.float(-0.6, 0.4))
  next = bumpNeed(next, 'bond', -0.18)
  if (sleeping) next = { ...next, sleepTicks: Math.max(0, next.sleepTicks - 1) }
  if (next.adventuring > 0) next = { ...next, adventuring: Math.max(0, next.adventuring - 1) }
  return next
}

export function applyTick(snapshot: SimSnapshot, rng: Rng): TickResult {
  const gameMinutes = snapshot.gameMinutes + TICK_MINUTES
  let creature = decay(snapshot.creature, rng)
  let inventory = snapshot.inventory
  let logs: LogEntry[] = []
  let journal: JournalEntry | null = null

  const action = decideAction(creature, snapshot.policy, inventory, rng)
  const resolved = resolveAction({ creature, inventory, policy: snapshot.policy, gameMinutes }, action, rng, 'auto')
  creature = resolved.snapshot.creature
  inventory = resolved.snapshot.inventory
  logs = resolved.logs
  journal = resolved.journal

  if (rng.chance(0.18) && action !== 'ponder') {
    logs.push(log(rng, gameMinutes, 'thought', innerThought(creature, rng)))
  }

  const evo = evolveIfNeeded(creature, rng, gameMinutes)
  creature = evo.creature
  if (evo.evolved && evo.blurb) {
    logs.push(log(rng, gameMinutes, 'evolve', evo.blurb))
  }

  const clock = dayNight(gameMinutes)
  if (clock.hour === 21 && clock.minute < TICK_MINUTES) {
    const beats = logs.map((l) => l.text)
    const dj = dailyJournal(creature, clock.day, beats, rng)
    journal = { id: rng.id('j-'), day: clock.day, title: dj.title, body: dj.body }
    logs.push(log(rng, gameMinutes, 'sys', `日誌を綴った: ${dj.title}`))
  }

  return {
    snapshot: { creature, inventory, policy: snapshot.policy, gameMinutes },
    logs,
    journal,
    evolved: evo.evolved,
    thought: logs.find((l) => l.kind === 'thought')?.text ?? null,
  }
}

export function applyCare(
  snapshot: SimSnapshot,
  action: ActionId,
  seed: number,
): ReturnType<typeof resolveAction> & { evolved: boolean } {
  const rng = createRng(seed ^ (snapshot.gameMinutes * 13 + 7))
  const resolved = resolveAction(snapshot, action, rng, 'care')
  const evo = evolveIfNeeded(resolved.snapshot.creature, rng, snapshot.gameMinutes)
  const logs = [...resolved.logs]
  if (evo.evolved && evo.blurb) logs.push(log(rng, snapshot.gameMinutes, 'evolve', evo.blurb))
  return {
    snapshot: { ...resolved.snapshot, creature: evo.creature },
    logs,
    journal: resolved.journal,
    evolved: evo.evolved,
  }
}

export function canCare(creature: Creature, action: ActionId, inventory: Inventory): string | null {
  if (creature.sleepTicks > 0 && action !== 'sleep' && action !== 'eat') {
    return `${creature.name} は休眠中。起こすなら給餌か、目覚めるのを待って。`
  }
  if (action === 'eat' && inventory.corefood <= 0 && inventory.starcandy <= 0) {
    return '食べ物が無い。遠征か採取を待って。'
  }
  if (action === 'adventure' && creature.needs.energy < 28) {
    return '活力が足りない。休ませてから遠征を。'
  }
  if (action === 'train' && creature.needs.energy < 18) {
    return '特訓できる活力が残っていない。'
  }
  return null
}
