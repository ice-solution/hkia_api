const express = require('express');
const { startSession, commitSession, getSession } = require('../controllers/sessionController');
const upload = require('../middleware/upload');

const router = express.Router();

router.post('/sessions/start', startSession);
router.post('/sessions', upload.single('image'), commitSession);
router.get('/', getSession);

module.exports = router;
