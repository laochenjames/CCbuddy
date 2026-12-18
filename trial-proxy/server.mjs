#!/usr/bin/env node
// CCagentX 免 Key 体验轻量代理（零依赖，Node.js 18+）
// 职责：校验匿名设备 5 次免费额度 -> 转发至本机统一中转网关 http://127.0.0.1:4000/v1

import http from "node:http";
import fs from "node:fs";
import path from "node:path";

const PORT = Number(process.env.PORT || 4010);
const GATEWAY_URL = (process.env.AI_GATEWAY_URL || "http://127.0.0.1:4000/v1").replace(/\/+$/, "");
const GATEWAY_KEY = (process.env.AI_GATEWAY_KEY || "").trim();
const DEFAULT_MODEL = (process.env.AI_GATEWAY_MODEL || "free-chat").trim();
const TRIAL_LIMIT = Number(process.env.TRIAL_LIMIT || 5);
const DATA_FILE = process.env.TRIAL_DATA_FILE || path.resolve("./trial_usage.json");

if (!GATEWAY_KEY) {
  console.error("[FATAL] 缺少环境变量 AI_GATEWAY_KEY（请通过 .env 或环境变量注入 ccagentx 子 Key）");
  process.exit(1);
}

let usageMap = {};
try {
  if (fs.existsSync(DATA_FILE)) {
    usageMap = JSON.parse(fs.readFileSync(DATA_FILE, "utf8")) || {};
  }
} catch (_) {
  usageMap = {};
}

function saveUsage() {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(usageMap, null, 2), "utf8");
  } catch (err) {
    console.error("[WARN] 写入用量文件失败:", err.message);
  }
}

function sendJson(res, status, obj) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, X-CC-Device-Id",
    "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
  });
  res.end(JSON.stringify(obj));
}

const server = http.createServer(async (req, res) => {
  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Content-Type, Authorization, X-CC-Device-Id",
      "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
    });
    return res.end();
  }

  if (req.method === "GET" && (req.url === "/health" || req.url === "/")) {
    return sendJson(res, 200, { ok: true, service: "ccagentx-trial-proxy", limit: TRIAL_LIMIT });
  }

  if (req.method !== "POST" || !req.url.endsWith("/chat/completions")) {
    return sendJson(res, 404, { error: { message: "Not Found" } });
  }

  const deviceId = String(req.headers["x-cc-device-id"] || "").trim().slice(0, 64);
  if (!deviceId || deviceId.length < 8) {
    return sendJson(res, 400, { error: { message: "缺少有效的设备标识（X-CC-Device-Id）" } });
  }

  const used = Number(usageMap[deviceId] || 0);
  if (used >= TRIAL_LIMIT) {
    return sendJson(res, 429, {
      error: { message: `5 次免 Key 体验额度已用完（${used}/${TRIAL_LIMIT}），请在左侧「配置 API Key」填入自带 Key 或中转站继续使用。` },
    });
  }

  let rawBody = "";
  for await (const chunk of req) {
    rawBody += chunk;
    if (rawBody.length > 256 * 1024) {
      return sendJson(res, 413, { error: { message: "请求体过大" } });
    }
  }

  let body;
  try {
    body = JSON.parse(rawBody || "{}");
  } catch (_) {
    return sendJson(res, 400, { error: { message: "JSON 格式错误" } });
  }

  const upstreamPayload = {
    model: body.model === "free-fast" ? "free-fast" : DEFAULT_MODEL,
    messages: Array.isArray(body.messages) ? body.messages : [],
    temperature: typeof body.temperature === "number" ? body.temperature : 0.65,
    max_tokens: Math.min(Number(body.max_tokens) || 2400, 3200),
    stream: false,
  };

  try {
    const upResp = await fetch(`${GATEWAY_URL}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${GATEWAY_KEY}`,
      },
      body: JSON.stringify(upstreamPayload),
    });
    const upText = await upResp.text();
    if (!upResp.ok) {
      return sendJson(res, upResp.status, { error: { message: `网关返回错误 (${upResp.status}): ${upText.slice(0, 200)}` } });
    }
    usageMap[deviceId] = used + 1;
    saveUsage();
    res.writeHead(200, {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "X-CC-Trial-Used": String(usageMap[deviceId]),
      "X-CC-Trial-Limit": String(TRIAL_LIMIT),
    });
    res.end(upText);
  } catch (err) {
    return sendJson(res, 502, { error: { message: `连接中转网关失败: ${err.message}` } });
  }
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`[ccagentx-trial-proxy] listening on http://127.0.0.1:${PORT} -> ${GATEWAY_URL} (model=${DEFAULT_MODEL}, limit=${TRIAL_LIMIT})`);
});
