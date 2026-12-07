# Session API 服務

HKIA Session API：遊戲開始建立 session、最終一次提交資料＋圖片，並提供 Admin Dashboard。

## 需求

- Node.js 18+
- MongoDB 6+（本地或遠端）

## 環境設定

1. 複製 `env.example` 為 `.env`
2. 設定下列環境變數：
   - `PORT`：API 監聽 port，預設 `3000`
   - `MONGODB_URI`：MongoDB 連線字串
   - `DOMAIN`：對外網域（用於 `share_url` / `image_url`）
   - `ADMIN_USERNAME` / `ADMIN_PASSWORD`：Admin 登入帳密
   - `JWT_SECRET`：Admin JWT 密鑰

## 啟動

```bash
npm install
npm run dev
```

- Admin Panel：`http://localhost:{PORT}/admin/`
- 圖片會儲存在專案根目錄 `uploads/`。Production 可將此目錄 mount 到 bucket。

## Client Flow

```text
1. 遊戲開始
   POST /sessions/start
   body: { device_id, location }
   → session_id, design_status=incomplete

2. 完成遊戲後一次提交
   POST /sessions  (multipart/form-data)
   fields: session_id, from, to, message, scent_selected,
           print_data(JSON string), image, lang?
   → 寫入資料＋圖片，自動 design_status=completed

3. 查詢
   GET /?session_id=...
```

## API 說明

### 1. Start Session（遊戲開始）

- **Method**: `POST /sessions/start`
- **Body**:
  ```json
  {
    "device_id": "device-abc-123",
    "location": "HKIA T1"
  }
  ```
- **Response**：`session_id`、`reference_no`、`design_status: "incomplete"` 等

### 2. Commit Session（最終提交，含圖片）

- **Method**: `POST /sessions`
- **Content-Type**: `multipart/form-data`
- **Fields**:
  - `session_id`（必填，來自 start）
  - `from` / `to` / `message`
  - `scent_selected`：`1` / `2` / `3`
  - `print_data`：JSON object 字串，例如 `{"template":"default","copies":1}`
  - `image`：圖片檔（jpeg/png/webp/gif，上限 10MB）
  - `lang`：可選，預設沿用 start 或 `zh`
- **說明**：成功後自動將 `design_status` 設為 `completed`。已 completed 的 session 不可再提交（409）。

### 3. 查詢 Session

- **Method**: `GET /?session_id={SESSION_ID}`

靜態檔案路徑：`GET /uploads/{filename}`

## Admin Panel

- 登入頁：`/admin/`
- Dashboard：每日玩家人數（device_id 去重）、場次、香味 1–3 趨勢圖（7 / 14 / 30 日，香港時區）
- Search：按日期／狀態／香味／關鍵字查每日 record

### Admin API

- `POST /api/admin/login` → `{ username, password }` → JWT
- `GET /api/admin/dashboard?range=7|14|30`（需 Bearer token）
- `GET /api/admin/sessions?date=&q=&design_status=&scent_selected=&page=&limit=`（需 Bearer token）

## Postman 測試

匯入 `hkia_api.postman_collection.json` 即可測試以上端點。
