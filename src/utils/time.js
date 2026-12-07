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

/** Readable unique ref, e.g. R20261207-145123-3847 */
const generateReferenceNo = () => {
  const p = getHktParts();
  const suffix = String(Math.floor(Math.random() * 10000)).padStart(4, '0');
  return `R${p.year}${p.month}${p.day}-${p.hour}${p.minute}${p.second}-${suffix}`;
};

module.exports = {
  formatHktCompact,
  formatHktIso,
  generateReferenceNo,
};
