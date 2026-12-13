/**
 * Shared storage adapter for the Goodwill Messages guestbook.
 * Zero external dependencies. Supports:
 * 1. Upstash Redis REST (UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN)
 * 2. Supabase REST (SUPABASE_URL + SUPABASE_ANON_KEY, table: wishes)
 * 3. In-memory fallback for local serverless dev without env vars
 */

const REDIS_KEY = 'abdulaziz_fatima:wishes';
const MAX_WISHES = 250;
const memoryStore = [];

function sanitizeWish(input) {
  const name = String(input?.name || '').trim().slice(0, 60);
  const message = String(input?.message || '').trim().slice(0, 400);

  if (!name || !message) {
    return null;
  }

  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name,
    message,
    createdAt: new Date().toISOString(),
  };
}

function hasUpstash() {
  return Boolean(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN);
}

function hasSupabase() {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY);
}

async function getFromUpstash() {
  const url = `${process.env.UPSTASH_REDIS_REST_URL}/lrange/${REDIS_KEY}/0/${MAX_WISHES - 1}`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${process.env.UPSTASH_REDIS_REST_TOKEN}` },
  });
  if (!res.ok) throw new Error('Upstash read failed');
  const data = await res.json();
  const list = Array.isArray(data.result) ? data.result : [];
  return list
    .map((item) => {
      try {
        return typeof item === 'string' ? JSON.parse(item) : item;
      } catch {
        return null;
      }
    })
    .filter(Boolean);
}

async function saveToUpstash(wish) {
  const pushUrl = `${process.env.UPSTASH_REDIS_REST_URL}/lpush/${REDIS_KEY}`;
  const res = await fetch(pushUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.UPSTASH_REDIS_REST_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify([JSON.stringify(wish)]),
  });
  if (!res.ok) throw new Error('Upstash write failed');
  return getFromUpstash();
}

async function getFromSupabase() {
  const base = process.env.SUPABASE_URL.replace(/\/$/, '');
  const url = `${base}/rest/v1/wishes?select=id,name,message,created_at&order=created_at.desc&limit=${MAX_WISHES}`;
  const res = await fetch(url, {
    headers: {
      apikey: process.env.SUPABASE_ANON_KEY,
      Authorization: `Bearer ${process.env.SUPABASE_ANON_KEY}`,
    },
  });
  if (!res.ok) throw new Error('Supabase read failed');
  const rows = await res.json();
  return (Array.isArray(rows) ? rows : []).map((row) => ({
    id: String(row.id),
    name: row.name,
    message: row.message,
    createdAt: row.created_at,
  }));
}

async function saveToSupabase(wish) {
  const base = process.env.SUPABASE_URL.replace(/\/$/, '');
  const url = `${base}/rest/v1/wishes`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      apikey: process.env.SUPABASE_ANON_KEY,
      Authorization: `Bearer ${process.env.SUPABASE_ANON_KEY}`,
      'Content-Type': 'application/json',
      Prefer: 'return=minimal',
    },
    body: JSON.stringify({
      name: wish.name,
      message: wish.message,
      created_at: wish.createdAt,
    }),
  });
  if (!res.ok) throw new Error('Supabase write failed');
  return getFromSupabase();
}

async function listWishes() {
  if (hasUpstash()) return getFromUpstash();
  if (hasSupabase()) return getFromSupabase();
  return [...memoryStore];
}

async function addWish(input) {
  const wish = sanitizeWish(input);
  if (!wish) {
    const err = new Error('Name and goodwill message are required.');
    err.statusCode = 400;
    throw err;
  }

  if (hasUpstash()) return saveToUpstash(wish);
  if (hasSupabase()) return saveToSupabase(wish);

  memoryStore.unshift(wish);
  if (memoryStore.length > MAX_WISHES) memoryStore.length = MAX_WISHES;
  return [...memoryStore];
}

module.exports = {
  listWishes,
  addWish,
};
