const IST_TIMEZONE = 'Asia/Kolkata';

/**
 * Formats a Date into YYYY-MM-DD in Asia/Kolkata (IST).
 */
function getISTDateString(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: IST_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${map.year}-${map.month}-${map.day}`;
}

/**
 * Adds N days to a YYYY-MM-DD date string and returns YYYY-MM-DD.
 */
function addDaysToDateString(dateStr, days) {
  const date = new Date(`${dateStr}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/**
 * Converts YYYY-MM-DD (IST midnight) to a UTC Date object.
 */
function istDateStringToDate(dateStr) {
  return new Date(`${dateStr}T00:00:00+05:30`);
}

const RANGE_DAYS = {
  '3D': 3,
  '1W': 7,
  '1M': 30,
  '2M': 60,
  '3M': 90,
  '6M': 180,
  '1Y': 365,
  ALL: null,
};

function resolveHistoryRangeBounds({ range = 'ALL', from, to, now = new Date() }) {
  const normalizedRange = String(range || 'ALL').toUpperCase();

  if (from || to) {
    const startDate = from ? new Date(`${from}T00:00:00+05:30`) : null;
    const endDate = to ? new Date(`${to}T23:59:59.999+05:30`) : now;
    return {
      range: 'CUSTOM',
      startDate: startDate && !Number.isNaN(startDate.getTime()) ? startDate : null,
      endDate: endDate && !Number.isNaN(endDate.getTime()) ? endDate : now,
    };
  }

  const days = Object.prototype.hasOwnProperty.call(RANGE_DAYS, normalizedRange)
    ? RANGE_DAYS[normalizedRange]
    : null;

  if (days === null) {
    return { range: 'ALL', startDate: null, endDate: now };
  }

  const startDate = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  return {
    range: normalizedRange,
    startDate,
    endDate: now,
  };
}

module.exports = {
  IST_TIMEZONE,
  getISTDateString,
  addDaysToDateString,
  istDateStringToDate,
  resolveHistoryRangeBounds,
  RANGE_DAYS,
};
