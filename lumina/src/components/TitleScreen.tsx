import { useState } from 'react'
import { CreatureView } from './CreatureView'
import { acceptHatch, continueGame, goTitle, patchLlm, resetAll, startHatch, useGame } from '../store'

export function TitleScreen({ onSettings }: { onSettings: () => void }) {
  const screen = useGame((s) => s.screen)
  const hatch = useGame((s) => s.hatch)
  const saved = useGame((s) => s.creature)
  const busy = useGame((s) => s.busy)

  if (screen === 'hatch') {
    return (
      <section className="title-wrap hatch-wrap">
        <p className="kicker">LUMINA</p>
        <h1>孵化</h1>
        {hatch.status === 'working' && (
          <div className="egg-spin" aria-live="polite">
            <div className="egg" />
            <p>{busy ?? '名前を決めています'}</p>
          </div>
        )}
        {hatch.status === 'ready' && hatch.creature && (
          <div className="hatch-reveal">
            <CreatureView creature={hatch.creature} size={240} />
            <h2>{hatch.creature.name}</h2>
            <p className="species">
              {hatch.creature.species} ／ {hatch.source === 'llm' ? 'LLMが命名' : '内蔵エンジンが命名'}
            </p>
            <p className="origin">{hatch.creature.origin}</p>
            <p className="personality">{hatch.creature.personality}</p>
            <div className="title-actions">
              <button className="primary" type="button" onClick={acceptHatch}>
                はじめる
              </button>
              <button type="button" className="ghost" onClick={goTitle}>
                戻る
              </button>
            </div>
          </div>
        )}
      </section>
    )
  }

  return (
    <section className="title-wrap">
      <p className="kicker">自動育成ゲーム</p>
      <h1>
        LUMINA
        <span>ルミナ孵化場</span>
      </h1>
      <p className="lede">
        ペットを孵化して方針を選ぶ。時間は勝手に進む。話しかけると返事が返る。APIキーは任意。
      </p>
      <div className="title-actions">
        <button className="primary" type="button" onClick={() => void startHatch()}>
          新しく孵化する
        </button>
        {saved && screen === 'title' && (
          <button type="button" onClick={continueGame}>
            続きから（{saved.name}）
          </button>
        )}
        <button type="button" className="ghost" onClick={onSettings}>
          設定
        </button>
      </div>
    </section>
  )
}

export function SettingsModal({ onClose }: { onClose: () => void }) {
  const llm = useGame((s) => s.settings.llm)
  const [key, setKey] = useState(llm.apiKey)

  return (
    <div className="modal-backdrop" role="dialog" aria-labelledby="settings-title" onClick={onClose}>
      <div
        className="modal"
        onClick={(e) => {
          e.stopPropagation()
        }}
      >
        <h2 id="settings-title">設定</h2>
        <p className="hint">
          APIキーが空なら内蔵エンジンが返事する。キーはブラウザにだけ保存する。OpenAI互換（Groq、OpenRouter、Ollama）も可。
        </p>
        <label className="check">
          <input
            type="checkbox"
            checked={llm.enabled}
            onChange={(e) => patchLlm({ enabled: e.target.checked })}
          />
          外部LLMを使う
        </label>
        <label>
          Base URL
          <input
            value={llm.baseUrl}
            onChange={(e) => patchLlm({ baseUrl: e.target.value })}
            placeholder="https://api.openai.com/v1"
          />
        </label>
        <label>
          モデル
          <input
            value={llm.model}
            onChange={(e) => patchLlm({ model: e.target.value })}
            placeholder="gpt-4o-mini"
          />
        </label>
        <label>
          APIキー
          <input
            type="password"
            value={key}
            onChange={(e) => {
              setKey(e.target.value)
              patchLlm({ apiKey: e.target.value })
            }}
            placeholder="sk-..."
            autoComplete="off"
          />
        </label>
        <div className="modal-actions">
          <button
            type="button"
            onClick={() => {
              if (window.confirm('セーブデータを消してタイトルに戻ります。')) resetAll()
              onClose()
            }}
          >
            セーブ消去
          </button>
          <button type="button" className="primary" onClick={onClose}>
            閉じる
          </button>
        </div>
      </div>
    </div>
  )
}
