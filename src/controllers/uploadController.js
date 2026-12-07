const Session = require('../models/session');
const { toSessionResponse } = require('./sessionController');

const uploadImage = async (req, res, next) => {
  try {
    const sessionId = req.body.session_id;

    if (!sessionId) {
      return res.status(400).json({ message: 'session_id 為必填參數' });
    }

    if (!req.file) {
      return res.status(400).json({ message: '請上傳圖片檔案（欄位名稱：image）' });
    }

    const session = await Session.findOne({ sessionId });
    if (!session) {
      return res.status(404).json({ message: '找不到對應 session' });
    }

    const domain = process.env.DOMAIN || 'http://localhost:3000';
    const imageUrl = `${domain}/uploads/${req.file.filename}`;

    session.imageUrl = imageUrl;
    await session.save();

    return res.status(200).json({
      image_url: imageUrl,
      session: toSessionResponse(session),
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  uploadImage,
};
