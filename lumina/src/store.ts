import { useSyncExternalStore } from 'react'
import type {
  ActionId,
  BattleResult,
  ChatMessage,
  Creature,
  GameSettings,
  HatchDraft,
  Inventory,
  JournalEntry,
  LogEntry,
  PanelId,
  ScreenId,
} from './types'
import { simulateBattle } from './engine/battle'
import { ELEMENT_LABEL, STAGE_LABEL, formatClock } from './engine/catalog'
import { addMemory } from './engine/creature'
import { hatchWithLlm, talkWithCore } from './engine/llm'
import { createRng, randomSeed } from './engine/rng'
import {
  clearSave,
  loadSave,
  loadSettings,
  writeSave,
  writeSettings,
  newInventory,
  type SaveBlob,
} from './engine/save'
import { applyCare, applyTick, canCare } from './engine/simulation'

export type GameState = {
  screen: ScreenId
  hatch: HatchDraft
  creature: Creature | null
  inventory: Inventory
  gameMinutes: number
  logs: LogEntry[]
  journal: JournalEntry[]
  chat: ChatMessage[]
  panel: PanelId
  settings: GameSettings
  busy: string | null
  toast: string | null
  battle: BattleResult | null
  talkDraft: string
  arenaNotice: string | null
}

type Listener = () => void
const listeners = new Set<Listener>()

function storage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}

function emit() {
  listeners.forEach((l) => l())
}

function persist() {
  if (!state.creature) return
  const blob: SaveBlob = {
    version: 1,
    creature: state.creature,
    inventory: state.inventory,
    gameMinutes: state.gameMinutes,
    logs: state.logs.slice(-120),
    journal: state.journal.slice(-40),
    chat: state.chat.slice(-80),
    panel: state.panel,
    policy: state.settings.policy,
    speed: state.settings.speed,
  }
  writeSave(storage(), blob)
}

function persistSettings() {
  writeSettings(storage(), state.settings)
}

function pushLogs(logs: LogEntry[]) {
  if (logs.length === 0) return
  state = { ...state, logs: [...state.logs, ...logs].slice(-160) }
}

function sys(text: string, kind: LogEntry['kind'] = 'sys') {
  const rng = createRng((state.gameMinutes + text.length) ^ 99)
  pushLogs([{ id: rng.id('log-'), at: state.gameMinutes, kind, text }])
}

const saved = loadSave(storage())
const settings0 = loadSettings(storage())

let state: GameState = saved
  ? {
      screen: 'habitat',
      hatch: { status: 'idle', source: 'local', creature: null, error: null },
      creature: saved.creature,
      inventory: saved.inventory,
      gameMinutes: saved.gameMinutes,
      logs: saved.logs,
      journal: saved.journal,
      chat: saved.chat,
      panel: saved.panel,
      settings: { ...settings0, policy: saved.policy, speed: saved.speed, running: true },
      busy: null,
      toast: null,
      battle: null,
      talkDraft: '',
      arenaNotice: null,
    }
  : {
      screen: 'title',
      hatch: { status: 'idle', source: 'local', creature: null, error: null },
      creature: null,
      inventory: newInventory(),
      gameMinutes: 8 * 60,
      logs: [],
      journal: [],
      chat: [],
      panel: 'log',
      settings: settings0,
      busy: null,
      toast: null,
      battle: null,
      talkDraft: '',
      arenaNotice: null,
    }

export function getState(): GameState {
  return state
}

export function subscribe(listener: Listener): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useGame<T>(selector: (s: GameState) => T): T {
  return useSyncExternalStore(
    subscribe,
    () => selector(state),
    () => selector(state),
  )
}

export function setTalkDraft(text: string) {
  state = { ...state, talkDraft: text }
  emit()
}

export function setPanel(panel: PanelId) {
  state = { ...state, panel }
  persist()
  emit()
}

export function setPolicy(policy: GameSettings['policy']) {
  state = { ...state, settings: { ...state.settings, policy } }
  persistSettings()
  persist()
  sys(`育成方針を「${policyLabel(policy)}」に切り替えた。核が新しい予定を組みはじめる。`)
  emit()
}

export function setSpeed(speed: GameSettings['speed']) {
  state = { ...state, settings: { ...state.settings, speed } }
  persistSettings()
  emit()
}

export function setRunning(running: boolean) {
  state = { ...state, settings: { ...state.settings, running } }
  emit()
}

export function patchLlm(partial: Partial<GameSettings['llm']>) {
  state = {
    ...state,
    settings: { ...state.settings, llm: { ...state.settings.llm, ...partial } },
  }
  persistSettings()
  emit()
}

export function dismissToast() {
  if (state.toast) {
    state = { ...state, toast: null }
    emit()
  }
}

export function goTitle() {
  state = { ...state, screen: 'title' }
  emit()
}

export async function startHatch() {
  state = {
    ...state,
    screen: 'hatch',
    hatch: { status: 'working', source: 'local', creature: null, error: null },
    busy: '核を孵化しています…',
  }
  emit()
  const seed = randomSeed()
  const now = 8 * 60
  const result = await hatchWithLlm(state.settings.llm, seed, now)
  state = {
    ...state,
    hatch: { status: 'ready', source: result.source, creature: result.creature, error: null },
    busy: null,
  }
  emit()
}

export function acceptHatch() {
  const creature = state.hatch.creature
  if (!creature) return
  const rng = createRng(creature.seed)
  state = {
    ...state,
    screen: 'habitat',
    creature,
    inventory: newInventory(),
    gameMinutes: creature.bornAt || 8 * 60,
    logs: [
      {
        id: rng.id('log-'),
        at: creature.bornAt,
        kind: 'evolve',
        text: `${creature.name}（${creature.species} / ${ELEMENT_LABEL[creature.element]}）が孵化した。語り部: ${state.hatch.source === 'llm' ? '外部LLM' : '内蔵'}。`,
      },
      {
        id: rng.id('log-'),
        at: creature.bornAt,
        kind: 'event',
        text: creature.origin,
      },
    ],
    journal: [
      {
        id: rng.id('j-'),
        day: 1,
        title: '孵化記録',
        body: `${creature.personality}\n${creature.origin}\n癖: ${creature.quirk}`,
      },
    ],
    chat: [
      {
        id: rng.id('c-'),
        at: creature.bornAt,
        role: 'sys',
        text: `${creature.name} の核回線が開いた。ことばを渡すと、育ち方が変わる。`,
      },
    ],
    panel: 'log',
    battle: null,
    hatch: { status: 'idle', source: 'local', creature: null, error: null },
    toast: `${creature.name} が目を覚ました`,
  }
  persist()
  emit()
}

export function continueGame() {
  if (!state.creature) return
  state = { ...state, screen: 'habitat' }
  emit()
}

export function resetAll() {
  clearSave(storage())
  state = {
    ...state,
    screen: 'title',
    creature: null,
    inventory: newInventory(),
    gameMinutes: 8 * 60,
    logs: [],
    journal: [],
    chat: [],
    battle: null,
    hatch: { status: 'idle', source: 'local', creature: null, error: null },
    toast: 'セーブを消去した',
  }
  emit()
}

export function tickOnce() {
  if (!state.creature || state.busy) return
  if (state.screen !== 'habitat') return
  const rng = createRng((state.creature.seed ^ (state.gameMinutes * 7919 + state.creature.xp * 13)) >>> 0)
  const result = applyTick(
    {
      creature: state.creature,
      inventory: state.inventory,
      policy: state.settings.policy,
      gameMinutes: state.gameMinutes,
    },
    rng,
  )
  state = {
    ...state,
    creature: result.snapshot.creature,
    inventory: result.snapshot.inventory,
    gameMinutes: result.snapshot.gameMinutes,
    logs: [...state.logs, ...result.logs].slice(-160),
    journal: result.journal ? [...state.journal, result.journal].slice(-40) : state.journal,
    toast: result.evolved ? `${result.snapshot.creature.name} が ${STAGE_LABEL[result.snapshot.creature.stage]} へ進化` : state.toast,
  }
  persist()
  emit()
}

export function care(action: ActionId) {
  if (!state.creature) return
  const blocked = canCare(state.creature, action, state.inventory)
  if (blocked) {
    state = { ...state, toast: blocked }
    emit()
    return
  }
  const result = applyCare(
    {
      creature: state.creature,
      inventory: state.inventory,
      policy: state.settings.policy,
      gameMinutes: state.gameMinutes,
    },
    action,
    state.creature.seed,
  )
  state = {
    ...state,
    creature: result.snapshot.creature,
    inventory: result.snapshot.inventory,
    logs: [...state.logs, ...result.logs].slice(-160),
    journal: result.journal ? [...state.journal, result.journal].slice(-40) : state.journal,
    toast: result.evolved ? `${result.snapshot.creature.name} が進化した` : state.toast,
  }
  persist()
  emit()
}

export async function sendTalk() {
  const text = state.talkDraft.trim()
  const speaker = state.creature
  if (!text || !speaker || state.busy) return
  const youMsg: ChatMessage = {
    id: `c-${Date.now()}`,
    at: state.gameMinutes,
    role: 'you',
    text,
  }
  state = {
    ...state,
    talkDraft: '',
    chat: [...state.chat, youMsg],
    busy: `${speaker.name} がことばを組み立てている…`,
    panel: 'talk',
  }
  emit()
  const reply = await talkWithCore(
    state.settings.llm,
    speaker,
    state.chat.filter((m) => m.role !== 'sys').map((m) => ({ role: m.role as 'you' | 'core', text: m.text })),
    text,
  )
  const live = state.creature ?? speaker
  const coreMsg: ChatMessage = {
    id: `c-${Date.now()}-r`,
    at: state.gameMinutes,
    role: 'core',
    text: reply.text,
  }
  let creature = addMemory(live, {
    id: `mem-${Date.now()}`,
    at: state.gameMinutes,
    kind: 'talk',
    text: `あなた「${text}」 / ${live.name}「${reply.text}」`,
    weight: 3,
  })
  creature = {
    ...creature,
    needs: {
      ...creature.needs,
      bond: Math.min(100, creature.needs.bond + 4),
      mood: Math.min(100, creature.needs.mood + 5),
    },
    xp: creature.xp + 3,
  }
  const talkLog: LogEntry = {
    id: `log-talk-${Date.now()}`,
    at: state.gameMinutes,
    kind: 'care',
    text: `対話 (${reply.source === 'llm' ? 'LLM' : '内蔵'}): ${reply.text}`,
  }
  state = {
    ...state,
    creature,
    chat: [...state.chat, coreMsg],
    busy: null,
    logs: [...state.logs, talkLog].slice(-160),
  }
  persist()
  emit()
}

export function runArena() {
  if (!state.creature) return
  if (state.creature.sleepTicks > 0) {
    state = { ...state, arenaNotice: `${state.creature.name} は休眠中。目覚めてから闘技を。`, panel: 'arena', toast: '休眠中は闘技できない' }
    emit()
    return
  }
  if (state.creature.needs.energy < 12) {
    state = { ...state, arenaNotice: '活力が足りない。休息してからもう一度。', panel: 'arena', toast: '闘技するには活力が足りない' }
    emit()
    return
  }
  const battle = simulateBattle(state.creature, (state.creature.seed ^ state.gameMinutes ^ state.creature.xp) >>> 0)
  let creature: Creature = {
    ...state.creature,
    xp: state.creature.xp + battle.xp,
    needs: {
      ...state.creature.needs,
      energy: Math.max(0, state.creature.needs.energy - 10),
      mood:
        battle.winner === 'you'
          ? Math.min(100, state.creature.needs.mood + 10)
          : Math.max(0, state.creature.needs.mood - 6),
    },
  }
  creature = addMemory(creature, {
    id: `mem-b-${Date.now()}`,
    at: state.gameMinutes,
    kind: 'battle',
    text: battle.summary,
    weight: 3,
  })
  const battleLog: LogEntry = {
    id: `log-b-${Date.now()}`,
    at: state.gameMinutes,
    kind: 'battle',
    text: `闘技場: vs ${battle.rival.name} — ${battle.summary} (+${battle.xp} XP)`,
  }
  const outcome = battle.winner === 'you' ? '勝利' : battle.winner === 'rival' ? '敗北' : '引き分け'
  state = {
    ...state,
    creature,
    battle,
    panel: 'arena',
    arenaNotice: `${outcome}  vs ${battle.rival.name}`,
    toast: `闘技 ${outcome}`,
    logs: [...state.logs, battleLog].slice(-160),
  }
  persist()
  emit()
}

function policyLabel(policy: GameSettings['policy']): string {
  const map = {
    free: '自由放任',
    train: '鍛錬重視',
    study: '探究学習',
    social: '社交交流',
    rest: '保養休息',
  }
  return map[policy]
}

export { formatClock }
