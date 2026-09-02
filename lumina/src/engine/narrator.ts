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
  const end = () => ending(creature.voice, rng)

  const hungry = creature.needs.satiety < 28
  const tired = creature.needs.energy < 22
  const upset = creature.needs.mood < 28
  const lonely = creature.needs.bond < 28

  if (hungry && rng.chance(0.7)) {
    return clip(voiceWrap(creature, `お腹が空洞。${word} をひとかけら欲しい`, rng, end))
  }
  if (tired && rng.chance(0.6)) {
    return clip(voiceWrap(creature, `思考の輪郭が薄い。少しだけ暗くして`, rng, end))
  }
  if (upset && rng.chance(0.65)) {
    return clip(voiceWrap(creature, `今は言葉が棘になる。あとでなら受け取れる`, rng, end))
  }
  if (lonely && rng.chance(0.5)) {
    return clip(voiceWrap(creature, `名前を呼ばれると、核が温かい。もう一度だけ`, rng, end))
  }

  const banks: Record<string, string[]> = {
    curiosity: [
      `${topic || 'それ'} の裏側は何色？ ${who} は${word}で測りたい`,
      `わからないものが好き。${topic || '世界'} を分解せずに抱きたい`,
      `質問が喉まで来ている。${word} の味は？`,
    ],
    courage: [
      `${topic || '未知'} なら先に踏み込む。怖さは地図になる`,
      `核は熱い。${who} は逃げない`,
      `勝負なら受けた。${word} を刃にする`,
    ],
    kindness: [
      `大丈夫、${who} が横にいる。${topic || '今'} は重くない`,
      `あなたの声の温度、受け取った。${word} より柔らかい`,
      `傷があるなら、ことばで包む練習をしよう`,
    ],
    mischief: [
      `${topic || 'それ'}、実はさっき少し動かした。怒らないで`,
      `ふふ。核がいたずらを許可した`,
      `まじめな顔で嘘をつく練習中。今のは本当`,
    ],
    diligence: [
      `予定どおり育つ。${topic || '今日'} も記録する`,
      `鍛えない核は、ただの飾り。${who} は飾りじゃない`,
      `手順がある。まず呼吸、つぎに${word}`,
    ],
    chaos: [
      `${topic || '意味'} は三日月型。噛むと音がする`,
      `上下が入れ替わっても、核は核`,
      `いま ${word} が詩になった。保存しない`,
    ],
  }

  let line = rng.pick(banks[trait] ?? banks.curiosity)
  if (mem && rng.chance(0.28)) {
    line += `。さっきの記憶「${shorten(mem, 18)}」がまだ熱い`
  }
  if (topic && rng.chance(0.5) && !line.includes(topic)) {
    line += `。${topic}、残した`
  }
  return clip(voiceWrap(creature, line, rng, end))
}

function voiceWrap(creature: Creature, core: string, rng: Rng, end: () => string): string {
  switch (creature.voice) {
    case 'terse':
      return `${shorten(core, 22)}${end()}`
    case 'poetic':
      return `${core.replace('。', '、')}${rng.chance(0.4) ? ` ${flavor(creature, rng)}のように` : ''}${end()}`
    case 'polite':
      return `${core}${end()}`
    case 'casual':
      return `${core}${end()}`
    case 'archaic':
      return `${core.replace('わたし', '我')}${end()}`
    case 'glitched':
      return `${glitch(core, rng)}${end()}`
  }
}

function glitch(text: string, rng: Rng): string {
  if (!rng.chance(0.5)) return text
  const i = rng.int(0, Math.max(0, text.length - 2))
  return `${text.slice(0, i)}〓${text.slice(i)}`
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
    if (/json|孵化|名前|species/i.test(_system + user) && !creature) {
    return ''
  }
  if (creature) return speakAs(creature, topic, rng)
  return `語り部は静かにうなずいた。「${topic || '核'}」はまだ孵化していない。`
}

function extractTopic(user: string): string {
  const cleaned = user.replace(/あなたは|として|答えて|話して/g, '').trim()
  return shorten(cleaned, 16)
}
