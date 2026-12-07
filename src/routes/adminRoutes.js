const express = require('express');
const requireAdmin = require('../middleware/adminAuth');
const {
  login,
  getDashboard,
  searchSessions,
  getSessionDetail,
} = require('../controllers/adminController');

const router = express.Router();

router.post('/login', login);
router.get('/dashboard', requireAdmin, getDashboard);
router.get('/sessions', requireAdmin, searchSessions);
router.get('/sessions/:sessionId', requireAdmin, getSessionDetail);

module.exports = router;
