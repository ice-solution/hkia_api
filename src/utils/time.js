const crypto = require('crypto');

const HKT = 'Asia/Hong_Kong';

const getHktParts = (date = new Date()) => {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: HKT,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(date);

  const map = Object.fromEntries(parts.filter((p) => p.type !== 'literal').map((p) => [p.type, p.value]));
  return map;
};

/** e.g. 20261207145123 */
const formatHktCompact = (date = new Date()) => {
  const p = getHktParts(date);
  return `${p.year}${p.month}${p.day}${p.hour}${p.minute}${p.second}`;
};

/** e.g. 2026-12-07T14:51:23+08:00 */
const formatHktIso = (date = new Date()) => {
  const p = getHktParts(date);
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}+08:00`;
};

/** 6-char uppercase alphanumeric, e.g. ABC123 */
const generateReferenceNo = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  const bytes = crypto.randomBytes(6);
  let result = '';
  for (let i = 0; i < 6; i += 1) {
    result += chars[bytes[i] % chars.length];
  }
  return result;
};

module.exports = {
  formatHktCompact,
  formatHktIso,
  generateReferenceNo,
};
