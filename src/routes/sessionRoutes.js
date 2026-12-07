const express = require('express');
const { createSession, getSession, updateDesignStatus } = require('../controllers/sessionController');
const { uploadImage } = require('../controllers/uploadController');
const upload = require('../middleware/upload');

const router = express.Router();

router.post('/sessions', createSession);
router.patch('/sessions/status', updateDesignStatus);
router.get('/', getSession);
router.post('/upload', upload.single('image'), uploadImage);

module.exports = router;
