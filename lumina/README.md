# LUMINA — ルミナ孵化場

LLM（または内蔵語り部）で育つ、自動AI育成ゲームです。

コアは方針に従って自分で食べ、休み、鍛え、遠征し、ことばを残します。あなたは世話と対話と闘技で干渉できます。OpenAI互換のAPIキーがあれば、核の命名・会話・遠征日誌を外部LLMに渡せます。キーが無くても内蔵の性格エンジンで遊べます。

## 遊び方

```bash
cd lumina
npm install
npm test
npm run dev
```

ブラウザで http://127.0.0.1:5173 を開きます。

1. 「新しいコアを孵化」
2. 育成方針（自由 / 鍛錬 / 探究 / 社交 / 休息）を選ぶ
3. 自動稼働のまま時間を進める。必要なら給餌・特訓・遠征・対話
4. 設定から外部LLM（OpenAI / Groq / OpenRouter / Ollama など）を接続可能

本番相当の静的配信:

```bash
npm run build
npm start   # http://127.0.0.1:8787
```

## 外部LLM

設定画面で「外部LLMを使う」を入れ、Base URL・モデル・APIキーを保存します。キーはブラウザの localStorage にだけ残り、同一オリジンの `/api/complete` プロキシ経由で上流へ送られます。

| 例 | Base URL | モデル例 |
| --- | --- | --- |
| OpenAI | `https://api.openai.com/v1` | `gpt-4o-mini` |
| Groq | `https://api.groq.com/openai/v1` | `llama-3.3-70b-versatile` |
| OpenRouter | `https://openrouter.ai/api/v1` | `openai/gpt-4o-mini` |
| Ollama | `http://127.0.0.1:11434/v1` | `llama3.1` |

## テスト

```bash
npm test
```
