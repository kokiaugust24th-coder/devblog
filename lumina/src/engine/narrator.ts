import type { Creature, VoiceId } from '../types'
import { ADVENTURE_HOOKS, ELEMENT_WORDS, RIVAL_TITLES } from './catalog'
import { dominantTrait } from './creature'
import type { Rng } from './rng'

const ENDINGS: Record<VoiceId, string[]> = {
  terse: ['。', '。…', '。'],
  poetic: ['。', '。', '…。'],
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

export function speakAs(creature: Creature, topic: string, rng: Rng): string {
  const trait = dominantTrait(creature.traits)
  const word = flavor(creature, rng)
  const mem = creature.memories.at(-1)?.text

  const hungry = creature.needs.satiety < 28
  const tired = creature.needs.energy < 22
  const upset = creature.needs.mood < 28
  const lonely = creature.needs.bond < 28

  let core: string
  if (hungry && rng.chance(0.7)) {
    core = rng.pick([`お腹が空いた`, `${word}が欲しい`, `何か食べたい`])
  } else if (tired && rng.chance(0.6)) {
    core = rng.pick([`少し眠い`, `休みたい`, `暗くして`])
  } else if (upset && rng.chance(0.65)) {
    core = rng.pick([`今は話せない`, `言葉が鋭い`, `あとでなら受け取れる`])
  } else if (lonely && rng.chance(0.5)) {
    core = rng.pick([`名前を呼んで`, `ひとりは嫌`, `そばにいて`])
  } else {
    const banks: Record<string, string[]> = {
      curiosity: [
        `${topic || 'それ'}って何？`,
        `${word}の話、もっと聞きたい`,
        `わからない。教えて`,
      ],
      courage: [
        `${topic || 'それ'}、やってみる`,
        `逃げない`,
        `先に行く`,
      ],
      kindness: [
        `大丈夫だよ`,
        `声、届いた`,
        `そばにいる`,
      ],
      mischief: [
        `${topic || 'それ'}、ちょっと動かした`,
        `今のは冗談`,
        `怒らないで`,
      ],
      diligence: [
        `${topic || '今日'}を記録する`,
        `予定どおりやる`,
        `まだ終わってない`,
      ],
      chaos: [
        `${topic || 'それ'}、よくわからない`,
        `順番が逆でもいい`,
        `${word}、変な味`,
      ],
    }
    core = rng.pick(banks[trait] ?? banks.curiosity)
    if (mem && rng.chance(0.22)) {
    core += `。さっきのことも覚えてる`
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
      return `${core}${e}`
    case 'polite':
      return `${core}${e.startsWith('です') || core.endsWith('です') ? '。' : e}`
    case 'casual':
      return `${core}${e}`
    case 'archaic':
      return `${core.replace('わたし', '我')}${rng.pick(['。', 'なり。'])}`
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
  _action: string,
  detail: string,
  _rng: Rng,
): string {
  return `${creature.name}：${detail}`
}

export function innerThought(creature: Creature, rng: Rng): string {
  const lines = [
    creature.needs.satiety < 40 ? '腹が減った' : '',
    creature.needs.energy < 40 ? '眠い' : '',
    creature.needs.mood < 40 ? '機嫌が悪い' : '',
    creature.quirk,
  ].filter((s) => s.length > 0)
  return `${creature.name}：「${rng.pick(lines)}」`
}

export function adventureTale(creature: Creature, rng: Rng): {
  title: string
  body: string
  hook: string
} {
  const hook = rng.pick(ADVENTURE_HOOKS)
  const title = rng.pick([
    `遠征`,
    `${creature.name}の外出`,
    `採取`,
  ])
  const body = `${creature.name}が外に出た。${hook}。`
  return { title, body, hook }
}

export function dailyJournal(creature: Creature, day: number, beats: string[], _rng: Rng): {
  title: string
  body: string
} {
  const title = `${day}日目`
  const body =
    beats.length > 0
      ? beats.slice(0, 4).join('\n')
      : `${creature.name}はあまり動かなかった。`
  return { title, body }
}

export function battleLine(attacker: string, move: string, _rng: Rng): string {
  return `${attacker}の${move}`
}

export function rivalTitle(rng: Rng): string {
  return rng.pick(RIVAL_TITLES)
}

export function hatchFallbackBlurb(creature: Creature): string {
  return `${creature.name}（${creature.species}）。${creature.origin}`
}

export function localComplete(_system: string, user: string, creature: Creature | null, rng: Rng): string {
  const topic = extractTopic(user)
  if (creature) return speakAs(creature, topic, rng)
  return `まだ孵化していない。`
}

function extractTopic(user: string): string {
  const cleaned = user.replace(/あなたは|として|答えて|話して/g, '').trim()
  return shorten(cleaned, 16)
}
