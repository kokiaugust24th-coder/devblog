import type {
  ActionId,
  BodyId,
  ElementId,
  ItemId,
  PolicyId,
  StageId,
  VoiceId,
} from '../types'

export const ELEMENT_LABEL: Record<ElementId, string> = {
  fire: '炎',
  water: '水',
  volt: '雷',
  bloom: '森',
  sky: '空',
  shade: '影',
  star: '星',
  void: '虚',
}

export const ELEMENT_HUE: Record<ElementId, number> = {
  fire: 18,
  water: 198,
  volt: 48,
  bloom: 132,
  sky: 210,
  shade: 268,
  star: 46,
  void: 286,
}

export const STAGE_LABEL: Record<StageId, string> = {
  egg: '卵核',
  spark: '幼核',
  bloom: '成長核',
  awake: '覚醒核',
  transcend: '超核',
}

export const STAGE_XP: Record<StageId, number> = {
  egg: 0,
  spark: 40,
  bloom: 160,
  awake: 420,
  transcend: 900,
}

export const POLICY_LABEL: Record<PolicyId, string> = {
  free: '自由放任',
  train: '鍛錬重視',
  study: '探究学習',
  social: '社交交流',
  rest: '保養休息',
}

export const POLICY_HINT: Record<PolicyId, string> = {
  free: '行動は性格に任せる',
  train: '特訓の割合を上げる',
  study: '学習と遠征を多めにする',
  social: '交流と遊びを多めにする',
  rest: '休眠と回復を多めにする',
}

export const VOICE_LABEL: Record<VoiceId, string> = {
  terse: '短文',
  poetic: '詩的',
  polite: '丁寧',
  casual: 'ため口',
  archaic: '古風',
  glitched: '混線',
}

export const ACTION_LABEL: Record<ActionId, string> = {
  eat: '補給',
  sleep: '休眠',
  play: '遊戯',
  train: '鍛錬',
  study: '探究',
  ponder: '黙考',
  social: '交流',
  adventure: '遠征',
  forage: '採取',
}

export const ITEM_LABEL: Record<ItemId, string> = {
  corefood: 'コアフード',
  starcandy: '星屑キャンディ',
  verse: '詩の断片',
  coil: '雷のコイル',
  cocoon: '霧の繭',
}

export const ITEM_HINT: Record<ItemId, string> = {
  corefood: '満腹を大きく回復',
  starcandy: '満腹と機嫌を回復',
  verse: '機嫌と知性を少し上げる',
  coil: '特訓の伸びを上げる',
  cocoon: '休息の回復量を上げる',
}

export const BODY_IDS: BodyId[] = [
  'orb',
  'droplet',
  'fox',
  'crystal',
  'jelly',
  'star',
  'moth',
  'serpent',
]

export const NAME_STEMS = [
  'ルミ',
  'ノア',
  'ソラ',
  'アオ',
  'ホタル',
  'ミズ',
  'カゲ',
  'ホシ',
  'ユウ',
  'アイ',
  'ネオン',
  'ハル',
  'ヨル',
  'シズ',
  'アカリ',
  'コトハ',
  'リン',
  'スズ',
  'ヒカリ',
  'ツキ',
  'サザナミ',
  'ココロ',
  'イクト',
  'ラナ',
  'セイラ',
  'ミツル',
  'アウラ',
  'ゼロ',
  'ニジ',
  'カスミ',
]

export const NAME_TAILS = [
  '',
  'ン',
  'ル',
  'ナ',
  'ト',
  'ム',
  'リ',
  'エル',
  'シア',
  'コア',
  'マル',
  'ノ',
  'イロ',
]

export const SPECIES = [
  '光核獣',
  '詩喰い',
  '雷クラゲ',
  '霧狐',
  '星クラゲ',
  '虚の仔',
  '灯トカゲ',
  '図書精霊',
  '鏡ペンギン',
  '砂時計竜',
  '虹コウモリ',
  '泡クジラ',
  '紙魚の王',
  '露の兎',
  '硝子ハチドリ',
  '夜オートマ',
  '旋律クラゲ',
  '棘のない龍',
  '雲羊',
  '回路ネコ',
]

export const QUIRKS = [
  '数字を見ると小さく鼻歌を歌う',
  '影を集めて枕にする',
  '同じ言葉を三度唱えないと落ち着かない',
  '雨の音をコレクションしている',
  'まばたきのたびに星図が書き換わる',
  '褒められると体温が 0.2 度上がる',
  '嘘をつくと体の輪郭がにじむ',
  '本の匂いを深く吸い込む',
  '沈黙を味見する',
  '時計の秒針に合わせて呼吸する',
  '他人の名前を色で覚える',
  '光が甘いと主張する',
  '鏡を見ると別の自分が少し遅れて動く',
  '小さな石に名前を付ける',
]

export const ORIGINS = [
  '図書館の雷のあと、ページが勝手にめくれ始めた。',
  '捨てられた詩の下書きが、槽の底で動いた。',
  'スリープ中の端末に、夢だけ残っていた。',
  '星図の誤植を、誤植のまま飼い始めた。',
  '実験室のガラスに映った顔が、本体より先に起きた。',
  '旅人が置いていった単語が、種になった。',
  'ネオン看板を伝う雨の速度を測りすぎた。',
  '未完成の計算が、冷える前に名前を持った。',
]

export const PERSONALITY_SEEDS = [
  '質問してから動く。',
  '退屈するとすぐ勝負したがる。',
  '先に相手の機嫌を見る。',
  '冗談のあとに本気の声が低くなる。',
  '予定がないと落ち着かない。',
  '黙っている人のそばにいるのが好き。',
  '怖いものにきれいな名前を付ける。',
  '順番を守らせたがる。',
]

export const ELEMENT_WORDS: Record<ElementId, string[]> = {
  fire: ['熱', '灯', '煤', '火花', '灼けた舌'],
  water: ['潮', '泡', '雨', '深い青', '濡れた音'],
  volt: ['雷', '閃光', '静電気', '白い筋', '震える線'],
  bloom: ['葉脈', '花粉', '若芽', '根', '緑の呼吸'],
  sky: ['風', '層雲', '高い窓', '羽根', '薄い青'],
  shade: ['影', '隙間', '夜の裏', '墨', '見えない段差'],
  star: ['星屑', '軌道', '夜光', '距離', '冷たい輝き'],
  void: ['空白', '反響', '未定義', '穴', '消えた名前'],
}

export const ADVENTURE_HOOKS = [
  '本棚の奥で自分の名前が先に書いてあるページを見つけた',
  '屋上の水槽に月が2つ浮いていた',
  '地下の配線が鳴っていたので止めた',
  '霧の廊下で昨日の自分に会った',
  '自販機が詩を売っていたので熱量と交換した',
  '時計塔の針が逆に動いていた',
  '相手と瞬き勝負をして負けた',
  '川に落ちたネオンを拾った',
  '閉館後の観測室で星の記録を写した',
  '古いAPIが入力待ちのまま残っていた',
]

export const RIVAL_TITLES = [
  '巷の火花',
  '無名の霧',
  '二周目の兎',
  '錆びた星',
  '試験管の王',
  '夜勤のクラゲ',
  '未提出の詩',
  '非常口の竜',
]

export function dayNight(gameMinutes: number): {
  day: number
  hour: number
  minute: number
  phase: 'dawn' | 'day' | 'dusk' | 'night'
} {
  const day = Math.floor(gameMinutes / (24 * 60)) + 1
  const tod = ((gameMinutes % (24 * 60)) + 24 * 60) % (24 * 60)
  const hour = Math.floor(tod / 60)
  const minute = tod % 60
  let phase: 'dawn' | 'day' | 'dusk' | 'night' = 'day'
  if (hour < 5 || hour >= 22) phase = 'night'
  else if (hour < 7) phase = 'dawn'
  else if (hour >= 18) phase = 'dusk'
  return { day, hour, minute, phase }
}

export function formatClock(gameMinutes: number): string {
  const { day, hour, minute } = dayNight(gameMinutes)
  return `${day}日目 ${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
}

export const TICK_MINUTES = 20
