import { describe, expect, it } from 'vitest'
import { emptyInventory, hatchLocal, moodOf, stageForXp } from './creature'
import { STAGE_XP } from './catalog'
import { applyCare, applyTick, decideAction } from './simulation'
import { createRng } from './rng'
import { simulateBattle } from './battle'
import { speakAs, narrateAction } from './narrator'
import { deserializeSave, serializeSave, type SaveBlob } from './save'
import { dayNight, formatClock, TICK_MINUTES } from './catalog'

describe('hatchLocal', () => {
  it('creates a named core with valid vitals', () => {
    const a = hatchLocal(42, 480)
    const b = hatchLocal(43, 480)
    expect(a.name.length).toBeGreaterThan(1)
    expect(a.species.length).toBeGreaterThan(1)
    expect(a.needs.satiety).toBeGreaterThan(0)
    expect(a.stage).toBe('spark')
    expect(a.id).not.toBe(b.id)
    expect(moodOf(a)).toBeTruthy()
  })

  it('is deterministic for a seed', () => {
    expect(hatchLocal(99, 0).name).toBe(hatchLocal(99, 0).name)
    expect(hatchLocal(99, 0).element).toBe(hatchLocal(99, 0).element)
  })
})

describe('simulation', () => {
  it('advances game time and writes logs', () => {
    const creature = hatchLocal(7, 0)
    const snap = {
      creature,
      inventory: emptyInventory(),
      policy: 'free' as const,
      gameMinutes: 8 * 60,
    }
    const result = applyTick(snap, createRng(11))
    expect(result.snapshot.gameMinutes).toBe(8 * 60 + TICK_MINUTES)
    expect(result.logs.length).toBeGreaterThan(0)
    expect(result.snapshot.creature.needs.satiety).toBeLessThanOrEqual(100)
  })

  it('train policy prefers training when needs are healthy', () => {
    const creature = hatchLocal(21, 0)
    creature.needs.satiety = 80
    creature.needs.energy = 80
    creature.needs.mood = 70
    const counts = { train: 0, other: 0 }
    for (let i = 0; i < 80; i++) {
      const action = decideAction(creature, 'train', emptyInventory(), createRng(100 + i))
      if (action === 'train') counts.train += 1
      else counts.other += 1
    }
    expect(counts.train).toBeGreaterThan(20)
  })

  it('player rest wakes the core and restores energy', () => {
    const creature = hatchLocal(3, 0)
    creature.needs.energy = 5
    creature.sleepTicks = 3
    const result = applyCare(
      { creature, inventory: emptyInventory(), policy: 'rest', gameMinutes: 100 },
      'sleep',
      3,
    )
    expect(result.snapshot.creature.sleepTicks).toBe(0)
    expect(result.snapshot.creature.needs.energy).toBeGreaterThan(30)
  })

  it('care feeding restores satiety when food exists', () => {
    const creature = hatchLocal(3, 0)
    creature.needs.satiety = 20
    const before = creature.needs.satiety
    const result = applyCare(
      { creature, inventory: emptyInventory(), policy: 'free', gameMinutes: 100 },
      'eat',
      3,
    )
    expect(result.snapshot.creature.needs.satiety).toBeGreaterThan(before)
    expect(result.snapshot.inventory.corefood + result.snapshot.inventory.starcandy).toBeLessThan(7)
  })

  it('evolves after enough xp', () => {
    expect(stageForXp(STAGE_XP.bloom)).toBe('bloom')
    const creature = hatchLocal(4, 0)
    creature.xp = STAGE_XP.bloom
    const result = applyTick(
      { creature, inventory: emptyInventory(), policy: 'study', gameMinutes: 200 },
      createRng(4),
    )
    expect(['bloom', 'awake', 'transcend']).toContain(result.snapshot.creature.stage)
  })
})

describe('battle', () => {
  it('returns a winner or draw and turn log', () => {
    const you = hatchLocal(5, 0)
    const result = simulateBattle(you, 12345)
    expect(result.turns.length).toBeGreaterThan(0)
    expect(['you', 'rival', 'draw']).toContain(result.winner)
    expect(result.xp).toBeGreaterThan(0)
    expect(result.rival.name.length).toBeGreaterThan(1)
  })
})

describe('narrator', () => {
    it('returns readable Japanese without mid-word cuts', () => {
      const creature = hatchLocal(8, 0)
      creature.needs.satiety = 10
      const line = speakAs(creature, 'おはよう', createRng(8))
      expect(line.length).toBeGreaterThan(2)
      expect(line).not.toMatch(/空薄|ひとめがり/)
    })

    it('writes logs as name plus fact', () => {
      const creature = hatchLocal(8, 0)
      expect(narrateAction(creature, 'eat', 'コアフードを食べた', createRng(1))).toBe(
        `${creature.name}：コアフードを食べた`,
      )
    })
})

describe('save', () => {
  it('roundtrips a blob', () => {
    const creature = hatchLocal(12, 60)
    const blob: SaveBlob = {
      version: 1,
      creature,
      inventory: emptyInventory(),
      gameMinutes: 60,
      logs: [],
      journal: [],
      chat: [],
      panel: 'log',
      policy: 'free',
      speed: 1,
    }
    const again = deserializeSave(serializeSave(blob))
    expect(again?.creature.name).toBe(creature.name)
    expect(again?.inventory.corefood).toBe(6)
  })

  it('rejects garbage', () => {
    expect(deserializeSave('nope')).toBeNull()
  })
})

describe('clock', () => {
  it('formats day and hour', () => {
    expect(formatClock(0)).toBe('1日目 00:00')
    expect(formatClock(8 * 60 + 20)).toBe('1日目 08:20')
    expect(dayNight(23 * 60).phase).toBe('night')
    expect(dayNight(12 * 60).phase).toBe('day')
  })
})
