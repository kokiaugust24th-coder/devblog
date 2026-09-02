import type { BattleResult, BattleTurn, Creature } from '../types'
import { hatchLocal, powerScore } from './creature'
import { battleLine, rivalTitle } from './narrator'
import { clamp, createRng } from './rng'

function maxHp(c: Creature): number {
  return 28 + c.stats.vitality * 3 + c.level * 4
}

function strike(atk: Creature, def: Creature, rng: ReturnType<typeof createRng>): { dmg: number; move: string } {
  const crit = rng.chance(0.08 + atk.traits.chaos / 400)
  const base = atk.stats.force * 1.1 + atk.stats.intellect * 0.55 + atk.stats.agility * 0.35
  const soak = def.stats.ward * 0.8 + def.stats.agility * 0.25
  const dmg = Math.max(2, Math.round((base - soak * 0.45) * rng.float(0.75, 1.18) * (crit ? 1.55 : 1)))
  const move = rng.pick([
    `${atk.element}核撃`,
    'ことばの刃',
    '軌道斬り',
    '沈黙突き',
    '共鳴バースト',
    '影縫い',
  ])
  return { dmg: crit ? dmg : dmg, move: crit ? `臨界${move}` : move }
}

export function simulateBattle(you: Creature, seed: number): BattleResult {
  const rng = createRng(seed)
  const rival = hatchLocal(rng.int(1, 1e9), you.bornAt)
  rival.name = `${rivalTitle(rng)}・${rival.name}`
  rival.stats = {
    vitality: Math.max(4, rival.stats.vitality + rng.int(-2, you.level + 1)),
    force: Math.max(4, rival.stats.force + rng.int(-1, you.level + 2)),
    ward: Math.max(4, rival.stats.ward + rng.int(-2, you.level + 1)),
    agility: Math.max(4, rival.stats.agility + rng.int(-1, you.level + 2)),
    intellect: Math.max(4, rival.stats.intellect + rng.int(-2, you.level + 1)),
    empathy: rival.stats.empathy,
  }

  let hpA = maxHp(you)
  let hpB = maxHp(rival)
  const capA = hpA
  const capB = hpB
  const turns: BattleTurn[] = []
  let guard = 0
  while (hpA > 0 && hpB > 0 && guard++ < 18) {
    const youFirst = you.stats.agility + rng.float(0, 4) >= rival.stats.agility + rng.float(0, 4)
    const order = youFirst ? ([you, rival] as const) : ([rival, you] as const)
    for (const actor of order) {
      if (hpA <= 0 || hpB <= 0) break
      const foe = actor === you ? rival : you
      const hit = strike(actor, foe, rng)
      if (actor === you) hpB = clamp(hpB - hit.dmg, 0, capB)
      else hpA = clamp(hpA - hit.dmg, 0, capA)
      turns.push({
        actor: actor.name,
        text: `${battleLine(actor.name, hit.move, rng)} ${hit.dmg} 損傷。`,
        hpA,
        hpB,
      })
    }
  }

  let winner: BattleResult['winner'] = 'draw'
  if (hpA > 0 && hpB <= 0) winner = 'you'
  else if (hpB > 0 && hpA <= 0) winner = 'rival'

  const xp = winner === 'you' ? 18 + Math.round(powerScore(rival.stats) / 12) : winner === 'draw' ? 8 : 6
  const summary =
    winner === 'you'
      ? `${you.name} が核を開いたまま立ち、${rival.name} は霧に戻った。`
      : winner === 'rival'
        ? `${rival.name} の方が、今日の沈黙が厚かった。`
        : `二つの核は同時に光を畳んだ。決着は翌日に持ち越し。`

  return { rival, winner, turns, xp, summary }
}
