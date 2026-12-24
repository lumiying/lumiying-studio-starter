# LumiYing Studio Starter

Lightweight, zero-dependency self-hosted web studio powered by the [LumiYing REST API v1](https://lumiying.com/api). Deploy in one click on **Dokploy**, **Railway**, **Zeabur**, or any Docker host to generate AI images and videos across LumiYing's live model catalog under one unified credit balance.

- **Studio Home:** [lumiying.com](https://lumiying.com)
- **Live Model Catalog:** [lumiying.com/models](https://lumiying.com/models)
- **Interactive API Docs:** [lumiying.com/api/docs](https://lumiying.com/api/docs)
- **Remote MCP Server (OAuth 2.1):** [lumiying.com/mcp](https://lumiying.com/mcp)
- **API Keys:** [lumiying.com/account?tab=api-keys](https://lumiying.com/account?tab=api-keys)

## Quick Start (Docker)

```bash
docker run -p 3000:3000 \
  -e LUMIYING_API_KEY=lm_live_your_key \
  ghcr.io/lumiying/lumiying-studio-starter:1.0.0
```

Leave `LUMIYING_API_KEY` empty to let each browser session supply its own LumiYing API key in the UI without storing it on the server.

## Run Locally

```bash
node --test server.test.mjs
LUMIYING_API_KEY=lm_live_your_key node server.mjs
```

Open `http://localhost:3000`. Health endpoint: `GET /health`.
