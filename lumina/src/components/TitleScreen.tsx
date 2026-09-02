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
        <p className="kicker">LUMINA NURSERY</p>
        <h1>孵化</h1>
        {hatch.status === 'working' && (
          <div className="egg-spin" aria-live="polite">
            <div className="egg" />
            <p>{busy ?? '核がことばを選んでいる…'}</p>
          </div>
        )}
        {hatch.status === 'ready' && hatch.creature && (
          <div className="hatch-reveal">
            <CreatureView creature={hatch.creature} size={240} />
            <h2>{hatch.creature.name}</h2>
            <p className="species">
              {hatch.creature.species} ／ {hatch.source === 'llm' ? '外部LLMが命名' : '内蔵語り部が命名'}
            </p>
            <p className="origin">{hatch.creature.origin}</p>
            <p className="personality">{hatch.creature.personality}</p>
            <div className="title-actions">
              <button className="primary" type="button" onClick={acceptHatch}>
                育成をはじめる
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
      <p className="kicker">ことばで育ち、ひとりでに生きる</p>
      <h1>
        LUMINA
        <span>ルミナ孵化場</span>
      </h1>
      <p className="lede">
        自律するAIコアを孵化し、方針だけ渡して見守る育成シミュレーション。
        内蔵の語り部でも遊べます。OpenAI互換のLLMを繋ぐと、核が自分の声で話します。
      </p>
      <div className="title-actions">
        <button className="primary" type="button" onClick={() => void startHatch()}>
          新しいコアを孵化
        </button>
        {saved && screen === 'title' && (
          <button type="button" onClick={continueGame}>
            続きから — {saved.name}
          </button>
        )}
        <button type="button" className="ghost" onClick={onSettings}>
          LLM / 設定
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
        <h2 id="settings-title">語り部設定</h2>
        <p className="hint">
          キーが空なら内蔵語り部（性格ベクトル＋記憶）が核の声を担当します。 OpenAI / Groq / OpenRouter /
          ローカルOllama など、OpenAI互換なら接続できます。キーはこのブラウザにだけ保存されます。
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
