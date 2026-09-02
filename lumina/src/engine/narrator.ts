import type { Creature, VoiceId } from '../types'
import { ADVENTURE_HOOKS, ELEMENT_WORDS, RIVAL_TITLES } from './catalog'
import { dominantTrait, rememberRecent } from './creature'
import type { Rng } from './rng'

const ENDINGS: Record<VoiceId, string[]> = {
  terse: ['。', '。…', '。'],
  poetic: ['。', '——。', '、と光が言った。'],
  polite: ['です。', 'ですね。', 'でしょうか。'],
  casual: ['だよ。', 'だね。', 'って。'],
  archaic: ['である。', 'ぞ。', 'なり。'],
  glitched: ['。', '…///', '。再同期。'],
}

function ending(voice: VoiceId, rng: Rng): string {
  return rng.pick(ENDINGS[voice])
}

function flavor(creature: Creature, rng: Rng): string {
  return rng.pick(ELEMENT_WORDS[creature.element])
}

function nameOrI(creature: Creature, rng: Rng): string {
  return rng.chance(0.45) ? creature.name : 'わたし'
}

export function speakAs(creature: Creature, topic: string, rng: Rng): string {
  const trait = dominantTrait(creature.traits)
  const word = flavor(creature, rng)
  const mem = creature.memories.at(-1)?.text
  const who = nameOrI(creature, rng)

  const hungry = creature.needs.satiety < 28
  const tired = creature.needs.energy < 22
  const upset = creature.needs.mood < 28
  const lonely = creature.needs.bond < 28

  let core: string
  if (hungry && rng.chance(0.7)) {
    core = rng.pick([`お腹が空いた`, `${word}をひとかけら欲しい`, `貯蔵が薄い`])
  } else if (tired && rng.chance(0.6)) {
    core = rng.pick([`少し眠い`, `回路を閉じたい`, `暗くして`])
  } else if (upset && rng.chance(0.65)) {
    core = rng.pick([`今は話せない`, `言葉が鋭い`, `あとでなら受け取れる`])
  } else if (lonely && rng.chance(0.5)) {
    core = rng.pick([`名前を呼んで`, `核がさむい`, `もう一度だけ、側にいて`])
  } else {
    const banks: Record<string, string[]> = {
      curiosity: [
        `${topic || 'それ'}の裏側は何色？`,
        `${who}は${word}で測りたい`,
        `${word}の味を教えて`,
      ],
      courage: [
        `${topic || '未知'}なら先に踏み込む`,
        `核は熱い。逃げない`,
        `${word}を刃にする`,
      ],
      kindness: [
        `大丈夫。${who}が横にいる`,
        `声の温度、受け取った`,
        `ことばで包む練習をしよう`,
      ],
      mischief: [
        `${topic || 'それ'}、少し動かした`,
        `核がいたずらを許可した`,
        `今のは本当だよ`,
      ],
      diligence: [
        `${topic || '今日'}も記録する`,
        `鍛えない核は飾り`,
        `まず呼吸、つぎに${word}`,
      ],
      chaos: [
        `${topic || '意味'}は三日月型`,
        `上下が入れ替わっても核は核`,
        `${word}が詩になった`,
      ],
    }
    core = rng.pick(banks[trait] ?? banks.curiosity)
    if (mem && rng.chance(0.22)) {
      core += `。さっきの記憶がまだ熱い`
    }
  }
  return clip(voiceWrap(creature, core, rng))
}

function voiceWrap(creature: Creature, core: string, rng: Rng): string {
  const e = ending(creature.voice, rng)
  switch (creature.voice) {
    case 'terse':
      return `${core.replace(/。/g, '')}${e}`
    case 'poetic':
      return `${core}${rng.chance(0.35) ? `。${flavor(creature, rng)}のように` : ''}${e}`
    case 'polite':
      return `${core}${e.startsWith('です') || core.endsWith('です') ? '。' : e}`
    case 'casual':
      return `${core}${e}`
    case 'archaic':
      return `${core.replace('わたし', '我').replace(creature.name, '我')}${e}`
    case 'glitched':
      return `${core}${rng.chance(0.4) ? ' …〓' : ''}${e}`
  }
}

function shorten(text: string, n: number): string {
  const t = text.replace(/[。．]/g, '')
  return t.length <= n ? t : `${t.slice(0, n)}…`
}

function clip(text: string): string {
  return text.replace(/\s+/g, ' ').trim()
}

export function narrateAction(
  creature: Creature,
  action: string,
  detail: string,
  rng: Rng,
): string {
  const word = flavor(creature, rng)
  const templates = [
    `${creature.name} は${action}した。${detail}`,
    `${creature.name} の核が${word}をまとって${action}。${detail}`,
    `自動ルーチン: ${action}。${creature.name} は ${detail}`,
  ]
  return rng.pick(templates)
}

export function innerThought(creature: Creature, rng: Rng): string {
  const word = flavor(creature, rng)
  const lines = [
    `「${word}が近い」`,
    `「今日の沈黙は厚い」`,
    `「名前、まだ自分に似合っている」`,
    `「${shorten(creature.quirk, 16)}」`,
    `「記録せよ。核は生きている」`,
    `「${rememberRecent(creature, 1) || '空白が好き'}」`,
  ]
  return `${creature.name}: ${rng.pick(lines)}`
}

export function adventureTale(creature: Creature, rng: Rng): {
  title: string
  body: string
  hook: string
} {
  const hook = rng.pick(ADVENTURE_HOOKS)
  const word = flavor(creature, rng)
  const title = rng.pick([
    `${word}の遠征`,
    `未明の採取`,
    `${creature.name} の横道`,
    `閉館後の地図`,
  ])
  const body = `${creature.name} は方針を胸に孵化場を出た。${hook}。帰り道、核の中に ${word} が一つ増えていた。${creature.quirk} せいか、報告は少し遅れた。`
  return { title, body, hook }
}

export function dailyJournal(creature: Creature, day: number, beats: string[], rng: Rng): {
  title: string
  body: string
} {
  const title = rng.pick([
    `${day}日目の核温`,
    `${creature.name} の観測録`,
    `ことばの残渣`,
    `${flavor(creature, rng)}日誌`,
  ])
  const body =
    beats.length > 0
      ? `${beats.slice(0, 4).join(' ')}\n性格核: ${shorten(creature.personality, 42)}\nいまの魂: ${shorten(creature.soul, 80)}`
      : `${creature.name} は静かな一日を核の内側で折りたたんだ。`
  return { title, body }
}

export function battleLine(attacker: string, move: string, rng: Rng): string {
  return rng.pick([
    `${attacker} の ${move}！`,
    `${attacker} が核を開いて ${move} を放つ。`,
    `閃光。${attacker} の ${move}。`,
  ])
}

export function rivalTitle(rng: Rng): string {
  return rng.pick(RIVAL_TITLES)
}

export function hatchFallbackBlurb(creature: Creature): string {
  return `${creature.name}（${creature.species}）が目を覚ました。${creature.origin} ${creature.personality}`
}

export function localComplete(_system: string, user: string, creature: Creature | null, rng: Rng): string {
  const topic = extractTopic(user)
  if (creature) return speakAs(creature, topic, rng)
  return `語り部は静かにうなずいた。「${topic || '核'}」はまだ孵化していない。`
}

function extractTopic(user: string): string {
  const cleaned = user.replace(/あなたは|として|答えて|話して/g, '').trim()
  return shorten(cleaned, 16)
}
