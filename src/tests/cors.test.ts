import assert from "node:assert/strict";
import request from "supertest";
import test from "node:test";
import { createApp } from "../app";

test("CORS allows configured local and production frontend origins only", async () => {
  const previousFrontendUrl = process.env.FRONTEND_URL;
  process.env.FRONTEND_URL = "http://localhost:5173, https://velora-frontend-gilt.vercel.app";
  const app = createApp();

  try {
    for (const origin of [
      "http://localhost:5173",
      "https://velora-frontend-gilt.vercel.app",
    ]) {
      const response = await request(app).get("/health").set("Origin", origin);
      assert.equal(response.headers["access-control-allow-origin"], origin);
      assert.equal(response.headers["access-control-allow-credentials"], undefined);
    }

    const preflight = await request(app)
      .options("/api/v1/auth/login")
      .set("Origin", "https://velora-frontend-gilt.vercel.app")
      .set("Access-Control-Request-Method", "POST")
      .set("Access-Control-Request-Headers", "authorization,content-type");
    assert.equal(preflight.status, 204);
    assert.equal(preflight.headers["access-control-allow-origin"], "https://velora-frontend-gilt.vercel.app");
    assert.match(preflight.headers["access-control-allow-methods"], /POST/);
    assert.equal(preflight.headers["access-control-allow-headers"], "authorization,content-type");

    const unlistedOrigin = await request(app).get("/health").set("Origin", "https://unlisted.example");
    assert.equal(unlistedOrigin.headers["access-control-allow-origin"], undefined);
  } finally {
    if (previousFrontendUrl === undefined) delete process.env.FRONTEND_URL;
    else process.env.FRONTEND_URL = previousFrontendUrl;
  }
});
