# Session API 服務

HKIA Session API：遊戲 session、圖片上傳、print queue、Printer WebSocket、Admin Dashboard。

## 需求

- Node.js 18+
- MongoDB 6+（本地或遠端）

## 環境設定

1. 複製 `env.example` 為 `.env`
2. 設定：
   - `PORT`、`MONGODB_URI`、`DOMAIN`
   - `ADMIN_USERNAME` / `ADMIN_PASSWORD` / `JWT_SECRET`

## 啟動

```bash
npm install
npm run dev
```

- Admin：`http://localhost:{PORT}/admin/`
- Printer WS path：`/printer-ws?location=YOUR_LOCATION`

## Client / Print Flow

```text
1. POST /sessions/start
   { device_id, location }
   → session_id, design_status=incomplete

2. POST /sessions (multipart)
   session_id + from/to/message/scent_selected/print_data + image
   → design_status=completed
   → print_status=pending
   → 隨機生成 reference_no（6 位大寫英數，例如 ABC123）回傳 client
   → 自動推送 WS event: print_job（完整 session object）

3. Printer device
   - 長連 WS：訂閱自己的 location，收 print_job
   - 兼用 REST 輪詢：GET /print-queue?location=...&status=pending

4. 列印結果（建議用 REST，最穩定可重試）
   POST /print-queue/status
   { session_id, print_status: "printed" | "failed" }

5. 當機重印
   POST /print-queue
   { session_id }
   → print_status=pending，再推一次 print_job
```

### 為什麼回報用 REST？

WebSocket 適合即時推送新單；但「列印完成」用 REST 最穩——斷線可重試、易對帳、唔會因為 socket drop 而丟狀態。WS 仍會廣播 `print_status_updated` 做即時同步。

## Print Status

| status | 意思 |
|--------|------|
| `pending` | 等待列印／在 queue |
| `printed` | 已列印 |
| `failed` | 列印失敗 |

`design_status=completed` 只代表用戶玩完並提交；真正印完睇 `print_status`。

## Print Queue API

- `GET /print-queue?location={id}&status=pending|printed|failed|all`
- `POST /print-queue` body: `{ "session_id": "..." }`（入 queue／重印）
- `POST /print-queue/status` body: `{ "session_id": "...", "print_status": "printed" }`

## Printer WebSocket（Socket.IO）

- URL：`http://{host}:{port}` ，path：`/printer-ws`
- Query：`location`（必填）
- Events（server → device）：
  - `subscribed`：`{ location }`
  - `print_job`：完整 session object
  - `print_status_updated`：完整 session object

Browser / Node 例子：

```js
import { io } from 'socket.io-client';

const socket = io('http://localhost:5779', {
  path: '/printer-ws',
  query: { location: 'HKIA T1' },
});

socket.on('subscribed', console.log);
socket.on('print_job', (session) => {
  // 列印 session...
  // 完成後 call POST /print-queue/status
});
```

## Session API

- `POST /sessions/start`
- `POST /sessions`（multipart commit）
- `GET /?session_id=...`

## Admin API

- `POST /api/admin/login`
- `GET /api/admin/dashboard?range=7|14|30`
- `GET /api/admin/sessions?...`（可篩 `print_status`）

## Postman

匯入 `hkia_api.postman_collection.json`。
