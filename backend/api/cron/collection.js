const crypto = require('crypto');
const { connectDatabase } = require('../../src/config/database');
const { enqueueDailyJobs } = require('../../src/queues/vercel');

function isAuthorized(req) {
  const secret = process.env.CRON_SECRET;
  const authorization = req.headers.authorization || '';
  if (!secret || !authorization.startsWith('Bearer ')) return false;
  const provided = authorization.slice('Bearer '.length);
  const expectedBuffer = Buffer.from(secret);
  const providedBuffer = Buffer.from(provided);
  return (
    expectedBuffer.length === providedBuffer.length &&
    crypto.timingSafeEqual(expectedBuffer, providedBuffer)
  );
}

module.exports = async function collectionCron(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  if (!isAuthorized(req)) return res.status(401).json({ error: 'Unauthorized' });

  try {
    await connectDatabase();
    const result = await enqueueDailyJobs('PRICE_COLLECTION');
    return res.status(200).json({ success: true, ...result });
  } catch (err) {
    console.error('Daily collection enqueue failed:', err.message);
    return res.status(500).json({ success: false, error: 'Could not enqueue collection jobs' });
  }
};

