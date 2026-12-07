const path = require('path');
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const connectDB = require('./config/db');
const sessionRoutes = require('./routes/sessionRoutes');
const adminRoutes = require('./routes/adminRoutes');

dotenv.config();

const app = express();
const port = process.env.PORT || 3000;

// CORS 設定 - 暫時允許所有來源
// TODO: 之後有 domain 時，可以改為：
// app.use(cors({
//   origin: process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:3000'],
//   credentials: true
// }));
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

app.use(express.json());
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));
app.use('/admin', express.static(path.join(process.cwd(), 'public/admin')));
app.use('/api/admin', adminRoutes);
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
  app.listen(port, () => {
    console.log(`Server running on port ${port}`);
    console.log(`Admin panel: http://localhost:${port}/admin/`);
  });
};

bootstrap().catch((err) => {
  console.error('應用程式啟動失敗', err);
  process.exit(1);
});
