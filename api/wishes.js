/**
 * Vercel Serverless Function: /api/wishes
 */

const { listWishes, addWish } = require('../lib/wishesStore');

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');

  try {
    if (req.method === 'GET') {
      const wishes = await listWishes();
      return res.status(200).json({ count: wishes.length, wishes });
    }

    if (req.method === 'POST') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
      const wishes = await addWish(body);
      return res.status(201).json({ count: wishes.length, wishes });
    }

    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    const status = err.statusCode || 500;
    return res.status(status).json({ error: err.message || 'Server error' });
  }
};
