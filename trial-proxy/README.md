# CCagentX 免 Key 体验代理（对接 `/opt/ai-gateway`）

为 Chrome 插件新用户提供 **5 次免配 Key 体验额度**，同时将真实子 Key 严格保留在服务器环境变量中，绝不泄露到前端扩展代码。

## 1. 为 CCagentX 签发独立子 Key

在服务器上执行：

```bash
cd /opt/ai-gateway && set -a && source .env && set +a && python3 scripts/issue_keys.py --products ccagentx
```

## 2. 启动本代理（Node.js 18+，零依赖）

```bash
export AI_GATEWAY_URL="http://127.0.0.1:4000/v1"
export AI_GATEWAY_KEY="<填入上面生成的 ccagentx 子 Key>"
export AI_GATEWAY_MODEL="free-chat"
export TRIAL_LIMIT="5"
export PORT="4010"

node server.mjs
```

（生产环境建议用 `pm2 start server.mjs --name ccagentx-trial` 或 `systemd` 常驻。）

## 3. Nginx 反代配置（挂到 `https://ccagentx.mycici.top/api/trial/`）

```nginx
location /api/trial/ {
    proxy_pass http://127.0.0.1:4010/;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_read_timeout 120s;
}
```

配置完成后，CCagentX 插件无需用户填任何 Key，新安装即可直接体验 5 次跨帖干货合成。
