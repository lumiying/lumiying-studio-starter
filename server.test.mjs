import test from "node:test";
import assert from "node:assert/strict";
import { createAppServer } from "./server.mjs";

async function withServer(fn) {
  const server = createAppServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  try {
    await fn(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test("GET /health returns 200 ok", async () => {
  await withServer(async (base) => {
    const res = await fetch(`${base}/health`);
    assert.equal(res.status, 200);
    const json = await res.json();
    assert.equal(json.ok, true);
    assert.equal(json.service, "lumiying-studio-starter");
  });
});

test("GET / renders responsive UI with LumiYing links", async () => {
  await withServer(async (base) => {
    const res = await fetch(`${base}/`);
    assert.equal(res.status, 200);
    const html = await res.text();
    assert.match(html, /LumiYing Studio Starter/);
    assert.match(html, /https:\/\/lumiying\.com\/api\/docs/);
    assert.match(html, /https:\/\/lumiying\.com\/mcp/);
  });
});

test("GET /api/credits without key returns 401 MISSING_API_KEY", async () => {
  const prev = process.env.LUMIYING_API_KEY;
  delete process.env.LUMIYING_API_KEY;
  try {
    await withServer(async (base) => {
      const res = await fetch(`${base}/api/credits`);
      assert.equal(res.status, 401);
      const json = await res.json();
      assert.equal(json.error.code, "MISSING_API_KEY");
    });
  } finally {
    if (prev !== undefined) process.env.LUMIYING_API_KEY = prev;
  }
});

test("GET /api/generations rejects path traversal IDs", async () => {
  await withServer(async (base) => {
    const res = await fetch(`${base}/api/generations/..%2Fcredits`);
    assert.equal(res.status, 400);
  });
});
