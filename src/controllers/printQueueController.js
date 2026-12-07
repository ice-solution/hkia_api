const Session = require('../models/session');
const { toSessionResponse } = require('./sessionController');
const { emitPrintJob, emitPrintStatusUpdated } = require('../services/printerHub');

const ALLOWED_PRINT_STATUS = ['pending', 'printed', 'failed'];

/** Device 輪詢：GET /print-queue?location=xxx&status=pending */
const listPrintQueue = async (req, res, next) => {
  try {
    const { location, status = 'pending' } = req.query;

    if (!location) {
      return res.status(400).json({ message: 'location 為必填 query 參數' });
    }

    const filter = {
      location,
      designStatus: 'completed',
    };

    if (status === 'all') {
      filter.printStatus = { $in: ALLOWED_PRINT_STATUS };
    } else if (ALLOWED_PRINT_STATUS.includes(status)) {
      filter.printStatus = status;
    } else {
      return res.status(400).json({
        message: 'status 僅能為 pending、printed、failed 或 all',
      });
    }

    const rows = await Session.find(filter).sort({ updatedAt: 1 });
    return res.status(200).json({
      location,
      status,
      total: rows.length,
      items: rows.map(toSessionResponse),
    });
  } catch (error) {
    return next(error);
  }
};

/** 手動入 queue／重印：POST /print-queue { session_id } */
const enqueuePrintJob = async (req, res, next) => {
  try {
    const { session_id: sessionId } = req.body;
    if (!sessionId) {
      return res.status(400).json({ message: 'session_id 為必填參數' });
    }

    const session = await Session.findOne({ sessionId });
    if (!session) {
      return res.status(404).json({ message: '找不到對應 session' });
    }

    if (session.designStatus !== 'completed') {
      return res.status(400).json({ message: '只有 design_status=completed 的 session 可以入 print queue' });
    }

    session.printStatus = 'pending';
    await session.save();

    const payload = toSessionResponse(session);
    emitPrintJob(session.location, payload);

    return res.status(200).json({
      message: '已加入 print queue',
      session: payload,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * 列印結果回報（建議用 REST，最穩定可重試）
 * POST /print-queue/status { session_id, print_status: printed|failed }
 */
const updatePrintStatus = async (req, res, next) => {
  try {
    const { session_id: sessionId, print_status: printStatus } = req.body;

    if (!sessionId) {
      return res.status(400).json({ message: 'session_id 為必填參數' });
    }

    if (!printStatus || !['printed', 'failed', 'pending'].includes(printStatus)) {
      return res.status(400).json({
        message: 'print_status 僅能為 pending、printed 或 failed',
      });
    }

    const session = await Session.findOne({ sessionId });
    if (!session) {
      return res.status(404).json({ message: '找不到對應 session' });
    }

    if (session.designStatus !== 'completed') {
      return res.status(400).json({ message: '此 session 尚未完成遊戲提交' });
    }

    session.printStatus = printStatus;
    await session.save();

    const payload = toSessionResponse(session);
    emitPrintStatusUpdated(session.location, payload);

    if (printStatus === 'pending') {
      emitPrintJob(session.location, payload);
    }

    return res.status(200).json({
      message: 'print_status 已更新',
      session: payload,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  listPrintQueue,
  enqueuePrintJob,
  updatePrintStatus,
};
