# Session API 服務

HKIA Session API：建立可分享的 design session、追蹤完成狀態，並支援圖片上傳。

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

## API 說明

### 1. 建立 Session（遊戲開始）

- **Method**: `POST /sessions`
- **Body**:
  ```json
  {
    "from": "sender",
    "to": "receiver",
    "message": "任意文字",
    "lang": "zh",
    "scent_selected": 1,
    "device_id": "device-abc-123",
    "location": "HKIA T1",
    "design_status": "incomplete",
    "print_data": {
      "template": "default",
      "copies": 1
    }
  }
  ```
- **說明**：
  - `message` 為字串
  - `scent_selected` 僅能 `1` / `2` / `3`
  - `design_status` 可省略，預設 `incomplete`
  - `print_data` 必填，必須為 JSON object
  - `reference_no`、`design_date_time`（GMT+8）由 server 自動產生

### 2. 查詢 Session

- **Method**: `GET /?session_id={SESSION_ID}`
- **說明**：回傳完整 session（含 `image_url`，方便 admin / QR 取圖）

### 3. 更新 Design Status

- **Method**: `PATCH /sessions/status`
- **Body**:
  ```json
  {
    "session_id": "...",
    "design_status": "completed"
  }
  ```
- **說明**：玩家完成流程後送 `completed`；中途離開則保持 `incomplete`

### 4. 上傳圖片

- **Method**: `POST /upload`
- **Content-Type**: `multipart/form-data`
- **Fields**:
  - `session_id`（text）
  - `image`（file，jpeg/png/webp/gif，上限 10MB）
- **Response**：回傳 `image_url`，並寫入該 session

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
