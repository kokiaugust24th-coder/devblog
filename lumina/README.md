# LUMINA

ブラウザで動く自動育成ゲーム。APIキーなしで遊べる。キーを入れると会話と命名がLLMになる。

## 30秒で見る

| 項目 | 中身 |
| --- | --- |
| 起動 | `cd lumina && npm install && npm test && npm run dev` → http://127.0.0.1:5173 |
| 遊び | 孵化 → 方針を選ぶ → 時間が進む → 給餌・対話・闘技 |
| 保存 | ブラウザの localStorage |
| テスト | `npm test`（Vitest 12件） |

## レビュー順

1. `src/engine/simulation.ts` 時間経過と行動
2. `src/engine/creature.ts` 孵化と進化
3. `src/components/` 画面
4. `src/engine/llm.ts` 外部API。キーが空なら使わない

触っていないもの: `articles/`、`published.jsonl`、既存の devblog ワークフロー。

## 外部LLM

設定で「外部LLMを使う」を入れる。キーはブラウザにだけ残る。`/api/complete` が上流へ中継する。

| サービス | Base URL | モデル例 |
| --- | --- | --- |
| OpenAI | `https://api.openai.com/v1` | `gpt-4o-mini` |
| Groq | `https://api.groq.com/openai/v1` | `llama-3.3-70b-versatile` |
| OpenRouter | `https://openrouter.ai/api/v1` | `openai/gpt-4o-mini` |
| Ollama | `http://127.0.0.1:11434/v1` | `llama3.1` |

## 本番相当

```bash
npm run build
npm start   # http://127.0.0.1:8787
```
