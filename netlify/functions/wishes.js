/**
 * Netlify Serverless Function: /.netlify/functions/wishes
 * Mapped from /api/wishes via netlify.toml
 */

const { listWishes, addWish } = require('../../lib/wishesStore');

exports.handler = async function (event) {
  const headers = {
    'Content-Type': 'application/json',
  };

  try {
    if (event.httpMethod === 'GET') {
      const wishes = await listWishes();
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ count: wishes.length, wishes }),
      };
    }

    if (event.httpMethod === 'POST') {
      const body = JSON.parse(event.body || '{}');
      const wishes = await addWish(body);
      return {
        statusCode: 201,
        headers,
        body: JSON.stringify({ count: wishes.length, wishes }),
      };
    }

    return {
      statusCode: 405,
      headers: { ...headers, Allow: 'GET, POST' },
      body: JSON.stringify({ error: 'Method not allowed' }),
    };
  } catch (err) {
    return {
      statusCode: err.statusCode || 500,
      headers,
      body: JSON.stringify({ error: err.message || 'Server error' }),
    };
  }
};
