# LumiYing Studio Starter

Lightweight, zero-dependency self-hosted web studio powered by the [LumiYing REST API v1](https://lumiying.com/api). Deploy on **Dokploy** or any Docker host to generate and edit images and videos across LumiYing's live model catalog under one unified credit balance.

LumiYing is an agentic creative studio built for creators, marketers, and visual teams. Generate and edit images and videos directly with leading AI models and focused creative tools, or move onto an infinite AI Agent Canvas to plan storyboards, run cloneable workflows, and apply reusable Skills — all under one unified credit balance.

## Explore LumiYing

- **Studio Home:** [lumiying.com](https://lumiying.com)
- **AI Video Generator:** [lumiying.com/tools/ai-video-generator](https://lumiying.com/tools/ai-video-generator)
- **Image to Video:** [lumiying.com/tools/image-to-video](https://lumiying.com/tools/image-to-video)
- **AI Image Generator:** [lumiying.com/tools/ai-image-generator](https://lumiying.com/tools/ai-image-generator)
- **AI Image Editor:** [lumiying.com/tools/ai-image-editor](https://lumiying.com/tools/ai-image-editor)
- **One-Click Workflows:** [lumiying.com/workflows](https://lumiying.com/workflows)
- **Live Model Catalog:** [lumiying.com/models](https://lumiying.com/models)
- **Recast Showcase:** [lumiying.com/showcase](https://lumiying.com/showcase)
- **Interactive API Docs:** [lumiying.com/api/docs](https://lumiying.com/api/docs)
- **Remote MCP Server (OAuth 2.1):** [lumiying.com/mcp](https://lumiying.com/mcp)
- **API Keys:** [lumiying.com/account?tab=api-keys](https://lumiying.com/account?tab=api-keys)
- **Plans & Unified Credits:** [lumiying.com/pricing](https://lumiying.com/pricing)

## Quick Start (Docker)

Pull from **GitHub Container Registry (GHCR)**:

```bash
docker run -p 3000:3000 \
  -e LUMIYING_API_KEY=lm_live_your_key \
  ghcr.io/lumiying/lumiying-studio-starter:1.0.0
```

Or pull from **Docker Hub** (once published):

```bash
docker run -p 3000:3000 \
  -e LUMIYING_API_KEY=lm_live_your_key \
  lumiying/lumiying-studio-starter:1.0.0
```

Leave `LUMIYING_API_KEY` empty to let each browser session supply its own LumiYing API key in the UI without storing it on the server.

## Run Locally

```bash
node --test server.test.mjs
LUMIYING_API_KEY=lm_live_your_key node server.mjs
```

Open `http://localhost:3000`. Health endpoint: `GET /health`.

## License

MIT
