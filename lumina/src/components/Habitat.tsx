import { useEffect, useRef } from 'react'
import type { ActionId, PanelId } from '../types'
import {
  ELEMENT_LABEL,
  ITEM_HINT,
  ITEM_LABEL,
  POLICY_HINT,
  POLICY_LABEL,
  STAGE_LABEL,
  VOICE_LABEL,
  dayNight,
  formatClock,
} from '../engine/catalog'
import { moodOf } from '../engine/creature'
import {
  care,
  dismissToast,
  goTitle,
  runArena,
  sendTalk,
  setPanel,
  setPolicy,
  setRunning,
  setSpeed,
  setTalkDraft,
  tickOnce,
  useGame,
} from '../store'
import { CreatureView } from './CreatureView'

const CARE: { id: ActionId; label: string }[] = [
  { id: 'eat', label: '給餌' },
  { id: 'play', label: '遊び' },
  { id: 'train', label: '特訓' },
  { id: 'study', label: '学習' },
  { id: 'sleep', label: '休息' },
  { id: 'adventure', label: '遠征' },
  { id: 'social', label: '交流' },
]

const PANELS: { id: PanelId; label: string }[] = [
  { id: 'log', label: 'ライブ' },
  { id: 'talk', label: '対話' },
  { id: 'journal', label: '日誌' },
  { id: 'arena', label: '闘技' },
]

function Meter({ label, value, accent }: { label: string; value: number; accent: string }) {
  return (
    <div className="meter">
      <div className="meter-label">
        <span>{label}</span>
        <span>{Math.round(value)}</span>
      </div>
      <div className="meter-track">
        <i style={{ width: `${Math.max(4, Math.min(100, value))}%`, background: accent }} />
      </div>
    </div>
  )
}

export function Habitat({ onSettings }: { onSettings: () => void }) {
  const creature = useGame((s) => s.creature)
  const inventory = useGame((s) => s.inventory)
  const minutes = useGame((s) => s.gameMinutes)
  const logs = useGame((s) => s.logs)
  const journal = useGame((s) => s.journal)
  const chat = useGame((s) => s.chat)
  const panel = useGame((s) => s.panel)
  const settings = useGame((s) => s.settings)
  const busy = useGame((s) => s.busy)
  const toast = useGame((s) => s.toast)
  const battle = useGame((s) => s.battle)
  const draft = useGame((s) => s.talkDraft)
  const arenaNotice = useGame((s) => s.arenaNotice)
  const logEnd = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!settings.running) return
    const ms = settings.speed === 16 ? 90 : settings.speed === 4 ? 280 : 1100
    const id = window.setInterval(() => tickOnce(), ms)
    return () => window.clearInterval(id)
  }, [settings.running, settings.speed])

  useEffect(() => {
    if (!toast) return
    const id = window.setTimeout(() => dismissToast(), 3200)
    return () => window.clearTimeout(id)
  }, [toast])

  useEffect(() => {
    logEnd.current?.scrollIntoView({ block: 'end' })
  }, [logs.length, chat.length, panel])

  if (!creature) return null

  const clock = formatClock(minutes)
  const phase = dayNight(minutes).phase
  const mood = moodOf(creature)

  return (
    <section className={`habitat phase-${phase}`}>
      <header className="topbar">
        <button type="button" className="brand" onClick={goTitle}>
          LUMINA
        </button>
        <div className="clock">{clock}</div>
        <div className="top-actions">
          <button type="button" className={settings.running ? 'on' : ''} onClick={() => setRunning(!settings.running)}>
            {settings.running ? '自動稼働' : '一時停止'}
          </button>
          {([1, 4, 16] as const).map((sp) => (
            <button key={sp} type="button" className={settings.speed === sp ? 'on' : ''} onClick={() => setSpeed(sp)}>
              {sp}x
            </button>
          ))}
          <button type="button" onClick={onSettings}>
            設定
          </button>
        </div>
      </header>

      <div className="habitat-grid">
        <div className="stage-col">
          <CreatureView creature={creature} size={300} />
          <label className="policy">
            育成方針
            <select value={settings.policy} onChange={(e) => setPolicy(e.target.value as typeof settings.policy)}>
              {(Object.keys(POLICY_LABEL) as (typeof settings.policy)[]).map((k) => (
                <option key={k} value={k}>
                  {POLICY_LABEL[k]}
                </option>
              ))}
            </select>
            <small>{POLICY_HINT[settings.policy]}</small>
          </label>
        </div>

        <div className="stat-col">
          <h2>
            {creature.name}
            <span>
              {STAGE_LABEL[creature.stage]} ・ {creature.species} ・ {ELEMENT_LABEL[creature.element]}
            </span>
          </h2>
          <p className="soul">{creature.personality}</p>
          <p className="quirk">癖: {creature.quirk} ／ 声: {VOICE_LABEL[creature.voice]}</p>
          <div className="meters">
            <Meter label="満腹" value={creature.needs.satiety} accent="#f0d27a" />
            <Meter label="活力" value={creature.needs.energy} accent="#7af0ff" />
            <Meter label="機嫌" value={creature.needs.mood} accent="#ff7ad9" />
            <Meter label="絆" value={creature.needs.bond} accent="#b8f27a" />
          </div>
          <dl className="stats">
            <div><dt>体力</dt><dd>{Math.round(creature.stats.vitality)}</dd></div>
            <div><dt>攻撃</dt><dd>{Math.round(creature.stats.force)}</dd></div>
            <div><dt>防御</dt><dd>{Math.round(creature.stats.ward)}</dd></div>
            <div><dt>速さ</dt><dd>{Math.round(creature.stats.agility)}</dd></div>
            <div><dt>知性</dt><dd>{Math.round(creature.stats.intellect)}</dd></div>
            <div><dt>感応</dt><dd>{Math.round(creature.stats.empathy)}</dd></div>
            <div><dt>Lv</dt><dd>{creature.level}</dd></div>
            <div><dt>XP</dt><dd>{Math.round(creature.xp)}</dd></div>
          </dl>
          <div className="inv">
            {(Object.keys(ITEM_LABEL) as (keyof typeof ITEM_LABEL)[]).map((id) => (
              <span key={id} title={ITEM_HINT[id]}>
                {ITEM_LABEL[id]} {inventory[id]}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="care-bar">
        {CARE.map((c) => (
          <button key={c.id} type="button" onClick={() => care(c.id)}>
            {c.label}
          </button>
        ))}
      </div>

      <div className="panel-tabs">
        {PANELS.map((p) => (
          <button key={p.id} type="button" className={panel === p.id ? 'on' : ''} onClick={() => setPanel(p.id)}>
            {p.label}
          </button>
        ))}
      </div>

      <div className="panel-body">
        {panel === 'log' && (
          <ol className="log">
            {logs.slice(-40).map((l) => (
              <li key={l.id} className={`k-${l.kind}`}>
                <time>{formatClock(l.at).split(' ')[1]}</time>
                {l.text}
              </li>
            ))}
            <div ref={logEnd} />
          </ol>
        )}

        {panel === 'talk' && (
          <div className="talk">
            <ol className="chat">
              {chat.map((m) => (
                <li key={m.id} className={`role-${m.role}`}>
                  <b>{m.role === 'you' ? 'あなた' : m.role === 'core' ? creature.name : 'システム'}</b>
                  <p>{m.text}</p>
                </li>
              ))}
              <div ref={logEnd} />
            </ol>
            <form
              className="talk-form"
              onSubmit={(e) => {
                e.preventDefault()
                void sendTalk()
              }}
            >
              <input
                value={draft}
                onChange={(e) => setTalkDraft(e.target.value)}
                placeholder={`${creature.name} にことばを渡す`}
                disabled={Boolean(busy)}
              />
              <button type="submit" className="primary" disabled={Boolean(busy) || !draft.trim()}>
                送信
              </button>
            </form>
          </div>
        )}

        {panel === 'journal' && (
          <div className="journal">
            {journal.length === 0 && <p>まだ日誌はない。夜か遠征を待つ。</p>}
            {[...journal].reverse().map((j) => (
              <article key={j.id}>
                <h3>
                  {j.day}日目 ・ {j.title}
                </h3>
                <p>{j.body}</p>
              </article>
            ))}
          </div>
        )}

        {panel === 'arena' && (
          <div className="arena">
            <p>核同士の短い衝突。勝敗は数値と乱数、実況は語り部が書く。</p>
            {arenaNotice && <p className="banner">{arenaNotice}</p>}
            <button type="button" className="primary" onClick={runArena} disabled={mood === 'asleep'}>
              闘技を開始
            </button>
            {mood === 'asleep' && <p className="hint">休眠中は闘技できない。目覚めるのを待つか休息を終えて。</p>}
            {battle && (
              <div className="battle">
                <h3>
                  vs {battle.rival.name}（{battle.rival.species}）
                </h3>
                <ol>
                  {battle.turns.map((t, i) => (
                    <li key={`${t.actor}-${i}`}>
                      {t.text}
                      <small>
                        {creature.name} {t.hpA} / {battle.rival.name} {t.hpB}
                      </small>
                    </li>
                  ))}
                </ol>
                <p className="summary">{battle.summary}</p>
              </div>
            )}
          </div>
        )}
      </div>

      {busy && <div className="busy">{busy}</div>}
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </section>
  )
}
