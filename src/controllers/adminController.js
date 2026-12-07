const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const Session = require('../models/session');
const { formatHktIso } = require('../utils/time');
const { toSessionResponse } = require('./sessionController');

const HKT = 'Asia/Hong_Kong';
const ALLOWED_RANGES = new Set([7, 14, 30]);

const safeEqual = (a, b) => {
  const left = Buffer.from(String(a || ''), 'utf8');
  const right = Buffer.from(String(b || ''), 'utf8');
  if (left.length !== right.length) {
    return false;
  }
  return crypto.timingSafeEqual(left, right);
};

const getHktDateString = (date = new Date()) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: HKT,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);

const addDaysToHktDate = (yyyyMmDd, days) => {
  const [y, m, d] = yyyyMmDd.split('-').map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d));
  utc.setUTCDate(utc.getUTCDate() + days);
  const yy = utc.getUTCFullYear();
  const mm = String(utc.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(utc.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
};

const hktDayBoundsUtc = (yyyyMmDd) => {
  // HKT = UTC+8, so day start 00:00 HKT = previous day 16:00 UTC
  const start = new Date(`${yyyyMmDd}T00:00:00+08:00`);
  const end = new Date(`${yyyyMmDd}T24:00:00+08:00`);
  return { start, end };
};

const login = async (req, res, next) => {
  try {
    const { username, password } = req.body;
    const adminUser = process.env.ADMIN_USERNAME;
    const adminPass = process.env.ADMIN_PASSWORD;
    const secret = process.env.JWT_SECRET;

    if (!adminUser || !adminPass || !secret) {
      return res.status(500).json({ message: '伺服器未完成 admin 設定' });
    }

    if (!username || !password) {
      return res.status(400).json({ message: 'username、password 為必填' });
    }

    if (!safeEqual(username, adminUser) || !safeEqual(password, adminPass)) {
      return res.status(401).json({ message: '帳號或密碼錯誤' });
    }

    const token = jwt.sign({ role: 'admin', username: adminUser }, secret, {
      expiresIn: process.env.JWT_EXPIRES_IN || '12h',
    });

    return res.status(200).json({
      token,
      username: adminUser,
      expires_in: process.env.JWT_EXPIRES_IN || '12h',
    });
  } catch (error) {
    return next(error);
  }
};

const getDashboard = async (req, res, next) => {
  try {
    const range = Number(req.query.range || 7);
    if (!ALLOWED_RANGES.has(range)) {
      return res.status(400).json({ message: 'range 僅能為 7、14、30' });
    }

    const endDate = getHktDateString();
    const startDate = addDaysToHktDate(endDate, -(range - 1));
    const { start } = hktDayBoundsUtc(startDate);
    const { end } = hktDayBoundsUtc(endDate);

    const rows = await Session.aggregate([
      {
        $match: {
          designDateTime: { $gte: start, $lt: end },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: {
              format: '%Y-%m-%d',
              date: '$designDateTime',
              timezone: HKT,
            },
          },
          sessions: { $sum: 1 },
          devices: { $addToSet: '$deviceId' },
          scent_1: {
            $sum: { $cond: [{ $eq: ['$scentSelected', 1] }, 1, 0] },
          },
          scent_2: {
            $sum: { $cond: [{ $eq: ['$scentSelected', 2] }, 1, 0] },
          },
          scent_3: {
            $sum: { $cond: [{ $eq: ['$scentSelected', 3] }, 1, 0] },
          },
          completed: {
            $sum: { $cond: [{ $eq: ['$designStatus', 'completed'] }, 1, 0] },
          },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const byDate = Object.fromEntries(
      rows.map((row) => [
        row._id,
        {
          date: row._id,
          players: row.devices.length,
          sessions: row.sessions,
          scent_1: row.scent_1,
          scent_2: row.scent_2,
          scent_3: row.scent_3,
          completed: row.completed,
        },
      ])
    );

    const series = [];
    for (let i = 0; i < range; i += 1) {
      const date = addDaysToHktDate(startDate, i);
      series.push(
        byDate[date] || {
          date,
          players: 0,
          sessions: 0,
          scent_1: 0,
          scent_2: 0,
          scent_3: 0,
          completed: 0,
        }
      );
    }

    const totals = series.reduce(
      (acc, day) => {
        acc.players += day.players;
        acc.sessions += day.sessions;
        acc.scent_1 += day.scent_1;
        acc.scent_2 += day.scent_2;
        acc.scent_3 += day.scent_3;
        acc.completed += day.completed;
        return acc;
      },
      { players: 0, sessions: 0, scent_1: 0, scent_2: 0, scent_3: 0, completed: 0 }
    );

    const scentTotals = [
      { scent: 1, count: totals.scent_1 },
      { scent: 2, count: totals.scent_2 },
      { scent: 3, count: totals.scent_3 },
    ].sort((a, b) => b.count - a.count);

    return res.status(200).json({
      range,
      timezone: HKT,
      start_date: startDate,
      end_date: endDate,
      totals,
      top_scents: scentTotals,
      series,
    });
  } catch (error) {
    return next(error);
  }
};

const searchSessions = async (req, res, next) => {
  try {
    const {
      date,
      q,
      design_status: designStatus,
      print_status: printStatus,
      scent_selected: scentSelected,
      page = '1',
      limit = '20',
    } = req.query;

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
    const filter = {};

    if (date) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return res.status(400).json({ message: 'date 格式須為 YYYY-MM-DD' });
      }
      const { start, end } = hktDayBoundsUtc(date);
      filter.designDateTime = { $gte: start, $lt: end };
    }

    if (designStatus) {
      if (!['incomplete', 'completed'].includes(designStatus)) {
        return res.status(400).json({ message: 'design_status 僅能為 incomplete 或 completed' });
      }
      filter.designStatus = designStatus;
    }

    if (printStatus) {
      if (!['pending', 'printed', 'failed'].includes(printStatus)) {
        return res.status(400).json({ message: 'print_status 僅能為 pending、printed 或 failed' });
      }
      filter.printStatus = printStatus;
    }

    if (typeof scentSelected !== 'undefined' && scentSelected !== '') {
      const scent = Number(scentSelected);
      if (![1, 2, 3].includes(scent)) {
        return res.status(400).json({ message: 'scent_selected 僅能為 1、2、3' });
      }
      filter.scentSelected = scent;
    }

    if (q) {
      const keyword = String(q).trim();
      if (keyword) {
        filter.$or = [
          { sessionId: { $regex: keyword, $options: 'i' } },
          { referenceNo: { $regex: keyword, $options: 'i' } },
          { from: { $regex: keyword, $options: 'i' } },
          { to: { $regex: keyword, $options: 'i' } },
          { deviceId: { $regex: keyword, $options: 'i' } },
          { location: { $regex: keyword, $options: 'i' } },
          { message: { $regex: keyword, $options: 'i' } },
        ];
      }
    }

    const [total, rows] = await Promise.all([
      Session.countDocuments(filter),
      Session.find(filter)
        .sort({ designDateTime: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
    ]);

    return res.status(200).json({
      page: pageNum,
      limit: limitNum,
      total,
      total_pages: Math.max(1, Math.ceil(total / limitNum)),
      items: rows.map(toSessionResponse),
    });
  } catch (error) {
    return next(error);
  }
};

const getSessionDetail = async (req, res, next) => {
  try {
    const { sessionId } = req.params;
    const session = await Session.findOne({ sessionId });
    if (!session) {
      return res.status(404).json({ message: '找不到對應 session' });
    }
    return res.status(200).json({
      ...toSessionResponse(session),
      created_at: formatHktIso(session.createdAt),
      updated_at: formatHktIso(session.updatedAt),
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  login,
  getDashboard,
  searchSessions,
  getSessionDetail,
};
