import type { Creature, LlmSettings } from '../types'
import { ELEMENT_LABEL, VOICE_LABEL } from './catalog'
import { createRng } from './rng'
import { hatchLocal } from './creature'
import { adventureTale, localComplete, speakAs } from './narrator'

export type ChatTurn = { role: 'system' | 'user' | 'assistant'; content: string }

const DEFAULT_SETTINGS: LlmSettings = {
  enabled: false,
  baseUrl: 'https://api.openai.com/v1',
  apiKey: '',
  model: 'gpt-4o-mini',
}

export function defaultLlmSettings(): LlmSettings {
  return { ...DEFAULT_SETTINGS }
}

function extractJson(text: string): Record<string, unknown> | null {
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start < 0 || end <= start) return null
  try {
    return JSON.parse(text.slice(start, end + 1)) as Record<string, unknown>
  } catch {
    return null
  }
}

export async function completeChat(settings: LlmSettings, messages: ChatTurn[], temperature = 0.9): Promise<string> {
  if (!settings.enabled || !settings.apiKey.trim()) {
    throw new Error('LLM_DISABLED')
  }
  const res = await fetch('/api/complete', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      baseUrl: settings.baseUrl.replace(/\/$/, ''),
      apiKey: settings.apiKey,
      model: settings.model,
      messages,
      temperature,
    }),
  })
  const data = (await res.json()) as { text?: string; error?: string }
  if (!res.ok) throw new Error(data.error || `LLM HTTP ${res.status}`)
  if (!data.text) throw new Error('empty completion')
  return data.text.trim()
}

export async function hatchWithLlm(settings: LlmSettings, seed: number, now: number): Promise<{ creature: Creature; source: 'local' | 'llm' }> {
  const local = hatchLocal(seed, now)
  if (!settings.enabled || !settings.apiKey.trim()) {
    return { creature: local, source: 'local' }
  }
  try {
    const text = await completeChat(settings, [
      {
        role: 'system',
        content:
          'あなたは日本語のAI育成ゲームの孵化エンジンです。ユニークなコアを1体、JSONのみで返してください。キー: name(短い日本語名), species(種族), element(fire|water|volt|bloom|sky|shade|star|void), personality(2文), origin(2文), quirk(癖1文), voice(terse|poetic|polite|casual|archaic|glitched)。',
      },
      {
        role: 'user',
        content: `seed=${seed}。既存の仮名は ${local.name}。もっと詩的で重複しにくい個体を。`,
      },
    ], 1)
    const json = extractJson(text)
    if (!json) return { creature: local, source: 'local' }
    const voice = String(json.voice ?? local.voice)
    const element = String(json.element ?? local.element)
    const allowedVoice = ['terse', 'poetic', 'polite', 'casual', 'archaic', 'glitched']
    const allowedEl = ['fire', 'water', 'volt', 'bloom', 'sky', 'shade', 'star', 'void']
    return {
      source: 'llm',
      creature: {
        ...local,
        name: String(json.name ?? local.name).slice(0, 12),
        species: String(json.species ?? local.species).slice(0, 16),
        element: (allowedEl.includes(element) ? element : local.element) as Creature['element'],
        personality: String(json.personality ?? local.personality).slice(0, 160),
        origin: String(json.origin ?? local.origin).slice(0, 200),
        quirk: String(json.quirk ?? local.quirk).slice(0, 80),
        voice: (allowedVoice.includes(voice) ? voice : local.voice) as Creature['voice'],
        soul: `${json.personality ?? local.personality} ${json.quirk ?? local.quirk}。${json.origin ?? local.origin}`,
      },
    }
  } catch {
    return { creature: local, source: 'local' }
  }
}

function creatureCard(c: Creature): string {
  return [
    `名前:${c.name}`,
    `種族:${c.species}`,
    `属性:${ELEMENT_LABEL[c.element]}`,
    `段階:${c.stage}`,
    `話し方:${VOICE_LABEL[c.voice]}`,
    `性格:${c.personality}`,
    `魂:${c.soul}`,
    `癖:${c.quirk}`,
    `満腹:${Math.round(c.needs.satiety)} 活力:${Math.round(c.needs.energy)} 機嫌:${Math.round(c.needs.mood)} 絆:${Math.round(c.needs.bond)}`,
    `最近の記憶:${c.memories.slice(-4).map((m) => m.text).join(' / ')}`,
  ].join('\n')
}

export async function talkWithCore(
  settings: LlmSettings,
  creature: Creature,
  history: { role: 'you' | 'core'; text: string }[],
  userText: string,
): Promise<{ text: string; source: 'local' | 'llm' }> {
  const rng = createRng((creature.seed ^ userText.length * 997) >>> 0)
  const local = speakAs(creature, userText, rng)
  if (!settings.enabled || !settings.apiKey.trim()) {
    return { text: local, source: 'local' }
  }
  try {
    const messages: ChatTurn[] = [
      {
        role: 'system',
        content: `あなたは育成中のAIコア「${creature.name}」本人です。1〜3文、日本語、性格と話し方を厳守。メタ発言禁止。状態:\n${creatureCard(creature)}`,
      },
      ...history.slice(-8).map((h) => ({
        role: (h.role === 'you' ? 'user' : 'assistant') as 'user' | 'assistant',
        content: h.text,
      })),
      { role: 'user', content: userText },
    ]
    const text = await completeChat(settings, messages, 0.95)
    return { text: text.slice(0, 280), source: 'llm' }
  } catch {
    return { text: local, source: 'local' }
  }
}

export async function narrateAdventureLlm(settings: LlmSettings, creature: Creature): Promise<{ title: string; body: string; source: 'local' | 'llm' }> {
  const rng = createRng((creature.seed + creature.xp * 17) >>> 0)
  const local = adventureTale(creature, rng)
  if (!settings.enabled || !settings.apiKey.trim()) {
    return { ...local, source: 'local' }
  }
  try {
    const text = await completeChat(settings, [
      {
        role: 'system',
        content: '日本語で短い遠征日誌をJSONで返す。キー: title, body。bodyは4文以内。個体の性格を反映。',
      },
      { role: 'user', content: creatureCard(creature) },
    ], 0.95)
    const json = extractJson(text)
    if (!json) return { ...local, source: 'local' }
    return {
      title: String(json.title ?? local.title).slice(0, 24),
      body: String(json.body ?? local.body).slice(0, 400),
      source: 'llm',
    }
  } catch {
    return { ...local, source: 'local' }
  }
}

export function offlineReply(system: string, user: string, creature: Creature | null): string {
  const rng = createRng((user.length * 13 + (creature?.seed ?? 1)) >>> 0)
  return localComplete(system, user, creature, rng)
}
