import test from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import bcrypt from 'bcryptjs';
import WebSocket from 'ws';
import { createApp } from '../server/index.js';
import { createStore } from '../server/store.js';

const apiToken = 'a'.repeat(64);

async function withApp(fn, locale = 'th') {
  const dir = mkdtempSync(join(tmpdir(), 'phonelink-hard-'));
  const app = createApp(
    {
      version: 1,
      server: { host: '127.0.0.1', port: 0, locale },
      admin: { username: 'admin', passwordHash: bcrypt.hashSync('secret', 4), configured: true },
      auth: { apiToken },
      telephony: {
        stateDbPath: join(dir, 'p.db'),
        requestTimeoutMs: 5000,
        maxAudioSeconds: 600,
        offlineNoticeDelayMs: 60000,
        iceServers: [],
      },
      hosts: [{ id: 'line-1', name: 'เครื่องที่ 1', token: '1'.repeat(64) }],
    },
    { enableWebRtc: false }
  );
  await app.start();
  const port = app.server.address().port;
  try {
    await fn({ port, base: `http://127.0.0.1:${port}`, dir });
  } finally {
    await app.close();
    rmSync(dir, { recursive: true, force: true });
  }
}

const wait = ms => new Promise(r => setTimeout(r, ms));

async function raw(port, head, frame) {
  const socket = net.connect(port, '127.0.0.1');
  socket.on('error', () => {});
  const upgrade =
    'Upgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\n';
  socket.write(`GET /ws/client HTTP/1.1\r\n${head}${upgrade}\r\n`);
  await wait(80);
  if (frame) socket.write(frame);
  await wait(80);
  socket.destroy();
}

test('malformed cookie, Host header or WebSocket frame cannot crash the server', async () => {
  await withApp(async ({ port, base }) => {
    await raw(port, 'Host: x\r\nCookie: phonelink_session=%\r\n');
    await raw(port, 'Host: [\r\n');
    await raw(port, 'Host: x\r\n', Buffer.from([0xff, 0x00, 0x01]));
    assert.equal((await fetch(`${base}/health`)).status, 200);
  });
});

test('client-supplied X-Forwarded-For entries cannot bypass the login limit', async () => {
  await withApp(async ({ base }) => {
    const attempt = i =>
      fetch(`${base}/api/auth/login`, {
        method: 'POST',
        headers: { 'X-Forwarded-For': `9.9.9.${i}, 203.0.113.7` },
        body: JSON.stringify({ username: 'admin', password: 'wrong' }),
      }).then(r => r.status);
    const codes = await Promise.all(Array.from({ length: 14 }, (_, i) => attempt(i)));
    assert.equal(codes.filter(c => c === 401).length, 10);
    assert.equal(codes.filter(c => c === 429).length, 4);
  });
});

test('cookie sessions are refused on cross-site WebSockets', async () => {
  await withApp(async ({ port, base }) => {
    const res = await fetch(`${base}/api/auth/login`, {
      method: 'POST',
      body: JSON.stringify({ username: 'admin', password: 'secret' }),
    });
    const cookie = res.headers.get('set-cookie').split(';')[0];
    const first = origin =>
      new Promise(resolve => {
        const ws = new WebSocket(`ws://127.0.0.1:${port}/ws/client`, { headers: { cookie, origin } });
        const timer = setTimeout(() => (ws.terminate(), resolve('no data')), 300);
        ws.once('message', m => (clearTimeout(timer), ws.close(), resolve(JSON.parse(m).t)));
      });
    assert.equal(await first(`http://127.0.0.1:${port}`), 'ready');
    assert.equal(await first('https://evil.example'), 'no data');
  });
});

test('responses follow the client language on HTTP and WebSocket', async () => {
  await withApp(async ({ port, base }) => {
    const get = lang =>
      fetch(`${base}/api/hosts/line-1/sms/5`, {
        headers: { Authorization: `Bearer ${apiToken}`, ...(lang ? { 'Accept-Language': lang } : {}) },
      }).then(async r => [r.status, (await r.json()).error]);
    assert.deepEqual(await get(''), [404, 'ไม่พบ SMS นี้']);
    assert.deepEqual(await get('en'), [404, 'SMS not found']);

    const ws = new WebSocket(`ws://127.0.0.1:${port}/ws/client?lang=en`);
    const next = () => new Promise(r => ws.once('message', m => r(JSON.parse(m))));
    await new Promise(r => ws.once('open', r));
    let reply = next();
    ws.send(JSON.stringify({ t: 'auth', token: apiToken }));
    assert.equal((await reply).hosts[0].error, 'Waiting for the host phone to connect');
    reply = next();
    ws.send(JSON.stringify({ t: 'lang', lang: 'th' }));
    assert.equal((await reply).hosts[0].error, 'รอเครื่องโฮสต์เชื่อมต่อ');
    ws.close();
  });
});

test('thread filter is exact, joins 08x and +668x, and LIKE wildcards are literal', () => {
  const dir = mkdtempSync(join(tmpdir(), 'phonelink-store-'));
  const store = createStore(join(dir, 'p.db'));
  try {
    const rows = ['0812345678', '+66812345678', '00812345678', 'AIS', 'AIS-Promo'];
    rows.forEach((number, i) =>
      store.upsertSms('h', { id: i + 1, number, body: i === 3 ? 'ลด 50%' : 'สวัสดี', date: i, type: 1, subscriptionId: 1 })
    );
    const ids = query => store.listSms('h', query).messages.map(m => m.id).sort();
    assert.deepEqual(ids({ thread: '0812345678' }), [1, 2]);
    assert.deepEqual(ids({ thread: '+66812345678' }), [1, 2]);
    assert.deepEqual(ids({ thread: 'AIS' }), [4]);
    assert.deepEqual(ids({ q: '50%' }), [4]);
    assert.deepEqual(ids({ q: '%' }), [4]);
    assert.deepEqual(ids({ q: 'สวัสดี' }), [1, 2, 3, 5]);
  } finally {
    store.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
