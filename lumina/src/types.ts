export type ElementId =
  | 'fire'
  | 'water'
  | 'volt'
  | 'bloom'
  | 'sky'
  | 'shade'
  | 'star'
  | 'void'

export type StageId = 'egg' | 'spark' | 'bloom' | 'awake' | 'transcend'

export type PolicyId = 'free' | 'train' | 'study' | 'social' | 'rest'

export type VoiceId = 'terse' | 'poetic' | 'polite' | 'casual' | 'archaic' | 'glitched'

export type ScreenId = 'title' | 'hatch' | 'habitat'

export type PanelId = 'log' | 'talk' | 'journal' | 'arena'

export type ActionId =
  | 'eat'
  | 'sleep'
  | 'play'
  | 'train'
  | 'study'
  | 'ponder'
  | 'social'
  | 'adventure'
  | 'forage'

export type ItemId = 'corefood' | 'starcandy' | 'verse' | 'coil' | 'cocoon'

export type BodyId =
  | 'orb'
  | 'droplet'
  | 'fox'
  | 'crystal'
  | 'jelly'
  | 'star'
  | 'moth'
  | 'serpent'

export type MoodId = 'ecstatic' | 'happy' | 'calm' | 'curious' | 'lonely' | 'tired' | 'hungry' | 'upset' | 'asleep'

export type Traits = {
  curiosity: number
  courage: number
  kindness: number
  mischief: number
  diligence: number
  chaos: number
}

export type Stats = {
  vitality: number
  force: number
  ward: number
  agility: number
  intellect: number
  empathy: number
}

export type Needs = {
  satiety: number
  energy: number
  mood: number
  bond: number
}

export type Appearance = {
  body: BodyId
  hue: number
  sat: number
  light: number
  eyes: number
  rings: number
  tendrils: number
  spots: number
  asymmetry: number
}

export type Memory = {
  id: string
  at: number
  kind: 'event' | 'talk' | 'adventure' | 'evolve' | 'battle'
  text: string
  weight: number
}

export type Inventory = Record<ItemId, number>

export type Creature = {
  id: string
  seed: number
  name: string
  species: string
  element: ElementId
  stage: StageId
  voice: VoiceId
  personality: string
  origin: string
  quirk: string
  soul: string
  traits: Traits
  stats: Stats
  needs: Needs
  appearance: Appearance
  xp: number
  level: number
  memories: Memory[]
  sleepTicks: number
  adventuring: number
  bornAt: number
  evolvedAt: number
}

export type LogEntry = {
  id: string
  at: number
  kind: 'sys' | 'act' | 'thought' | 'event' | 'care' | 'battle' | 'evolve'
  text: string
}

export type JournalEntry = {
  id: string
  day: number
  title: string
  body: string
}

export type ChatMessage = {
  id: string
  at: number
  role: 'you' | 'core' | 'sys'
  text: string
}

export type BattleTurn = {
  actor: string
  text: string
  hpA: number
  hpB: number
}

export type BattleResult = {
  rival: Creature
  winner: 'you' | 'rival' | 'draw'
  turns: BattleTurn[]
  xp: number
  summary: string
}

export type LlmSettings = {
  enabled: boolean
  baseUrl: string
  apiKey: string
  model: string
}

export type GameSettings = {
  speed: 1 | 4 | 16
  running: boolean
  policy: PolicyId
  llm: LlmSettings
}

export type HatchDraft = {
  status: 'idle' | 'working' | 'ready' | 'error'
  source: 'local' | 'llm'
  creature: Creature | null
  error: string | null
}

export type SimSnapshot = {
  creature: Creature
  inventory: Inventory
  policy: PolicyId
  gameMinutes: number
}

export type TickResult = {
  snapshot: SimSnapshot
  logs: LogEntry[]
  journal: JournalEntry | null
  evolved: boolean
  thought: string | null
}
