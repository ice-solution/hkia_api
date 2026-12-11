const path = require('path');
const http = require('http');
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const { Server } = require('socket.io');
const connectDB = require('./config/db');
const ensureSessionIndexes = require('./config/ensureIndexes');
const Session = require('./models/session');
const sessionRoutes = require('./routes/sessionRoutes');
const adminRoutes = require('./routes/adminRoutes');
const printQueueRoutes = require('./routes/printQueueRoutes');
const { initPrinterHub } = require('./services/printerHub');

dotenv.config();

const app = express();
const server = http.createServer(app);
const port = process.env.PORT || 3000;

const io = new Server(server, {
  path: '/printer-ws',
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});
initPrinterHub(io);

// CORS 設定 - 暫時允許所有來源
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

app.use(express.json());
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));
app.use('/admin', express.static(path.join(process.cwd(), 'public/admin')));
app.use('/api/admin', adminRoutes);
app.use(printQueueRoutes);
app.use(sessionRoutes);

app.use((err, req, res, next) => {
  console.error(err);
  if (err instanceof Error && err.message.includes('只接受')) {
    return res.status(400).json({ message: err.message });
  }
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ message: '圖片大小不可超過 10MB' });
  }
  return res.status(500).json({ message: '伺服器錯誤，請稍後再試' });
});

const bootstrap = async () => {
  await connectDB();
  await ensureSessionIndexes(Session);
  server.listen(port, () => {
    console.log(`Server running on port ${port}`);
    console.log(`Admin panel: http://localhost:${port}/admin/`);
    console.log(`Printer WS: ws://localhost:${port}/printer-ws?location=YOUR_LOCATION`);
  });
};

bootstrap().catch((err) => {
  console.error('應用程式啟動失敗', err);
  process.exit(1);
});
