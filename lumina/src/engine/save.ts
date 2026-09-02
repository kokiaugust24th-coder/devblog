import type {
  ChatMessage,
  Creature,
  GameSettings,
  Inventory,
  JournalEntry,
  LogEntry,
  PanelId,
} from '../types'
import { defaultLlmSettings } from './llm'
import { emptyInventory } from './creature'

export const SAVE_KEY = 'lumina.save.v1'
export const SETTINGS_KEY = 'lumina.settings.v1'

export type SaveBlob = {
  version: 1
  creature: Creature
  inventory: Inventory
  gameMinutes: number
  logs: LogEntry[]
  journal: JournalEntry[]
  chat: ChatMessage[]
  panel: PanelId
  policy: GameSettings['policy']
  speed: GameSettings['speed']
}

export function defaultSettings(): GameSettings {
  return {
    speed: 1,
    running: true,
    policy: 'free',
    llm: defaultLlmSettings(),
  }
}

export function serializeSave(blob: SaveBlob): string {
  return JSON.stringify(blob)
}

export function deserializeSave(raw: string): SaveBlob | null {
  try {
    const data = JSON.parse(raw) as Partial<SaveBlob>
    if (data.version !== 1 || !data.creature || !data.inventory) return null
    return data as SaveBlob
  } catch {
    return null
  }
}

export function loadSave(storage: Pick<Storage, 'getItem'> | null): SaveBlob | null {
  if (!storage) return null
  const raw = storage.getItem(SAVE_KEY)
  if (!raw) return null
  return deserializeSave(raw)
}

export function writeSave(storage: Pick<Storage, 'setItem'> | null, blob: SaveBlob): void {
  if (!storage) return
  storage.setItem(SAVE_KEY, serializeSave(blob))
}

export function clearSave(storage: Pick<Storage, 'removeItem'> | null): void {
  if (!storage) return
  storage.removeItem(SAVE_KEY)
}

export function loadSettings(storage: Pick<Storage, 'getItem'> | null): GameSettings {
  const base = defaultSettings()
  if (!storage) return base
  const raw = storage.getItem(SETTINGS_KEY)
  if (!raw) return base
  try {
    const parsed = JSON.parse(raw) as Partial<GameSettings> & { llm?: Partial<GameSettings['llm']> }
    return {
      ...base,
      ...parsed,
      llm: { ...base.llm, ...(parsed.llm ?? {}) },
      speed: parsed.speed === 4 || parsed.speed === 16 ? parsed.speed : 1,
    }
  } catch {
    return base
  }
}

export function writeSettings(storage: Pick<Storage, 'setItem'> | null, settings: GameSettings): void {
  if (!storage) return
  storage.setItem(SETTINGS_KEY, JSON.stringify(settings))
}

export function newInventory(): Inventory {
  return emptyInventory()
}
