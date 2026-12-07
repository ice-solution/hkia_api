const express = require('express');
const {
  listPrintQueue,
  enqueuePrintJob,
  updatePrintStatus,
} = require('../controllers/printQueueController');

const router = express.Router();

router.get('/print-queue', listPrintQueue);
router.post('/print-queue', enqueuePrintJob);
router.post('/print-queue/status', updatePrintStatus);

module.exports = router;
