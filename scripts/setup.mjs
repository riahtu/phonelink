#!/usr/bin/env node
// สร้าง config.yaml พร้อมโทเคนแบบสุ่ม / Creates config.yaml with random tokens.
//   npm run setup -- --domain phone.example.com --turn-host turn.example.com [--lang th|en] [--docker]
//                    [--host line-1="เครื่องที่ 1" ...] [--out config.yaml] [--force]
import { chmodSync, chownSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { stringify } from 'yaml';
import { loadConfig } from '../server/config.js';

const { values: o } = parseArgs({
  options: {
    domain: { type: 'string', default: '' },
    'turn-host': { type: 'string', default: '' },
    'turn-secret': { type: 'string', default: '' },
    lang: { type: 'string', default: 'th' },
    username: { type: 'string', default: 'admin' },
    host: { type: 'string', multiple: true, default: [] },
    docker: { type: 'boolean', default: false },
    out: { type: 'string', default: 'config.yaml' },
    force: { type: 'boolean', default: false },
  },
});
const en = o.lang === 'en';
const say = (th, english) => console.log(en ? english : th);
const out = resolve(o.out);

if (existsSync(out) && !o.force) {
  say(`มีไฟล์ ${out} อยู่แล้ว จึงไม่เขียนทับ (ใช้ --force หากต้องการสร้างใหม่ โทเคนเดิมจะใช้ไม่ได้)`,
    `${out} already exists and was left alone (use --force to recreate it; old tokens stop working)`);
  process.exit(1);
}

const hex = n => randomBytes(n).toString('hex');
const password = randomBytes(12).toString('base64url');
const turnHost = o['turn-host'] || (o.domain ? o.domain : '');
const turnSecret = o['turn-secret'] || hex(16);
const hosts = (o.host.length ? o.host : [`line-1=${en ? 'Phone 1' : 'เครื่องที่ 1'}`]).map(item => {
  const at = item.indexOf('=');
  const id = at > 0 ? item.slice(0, at) : item;
  return { id, name: at > 0 ? item.slice(at + 1) : item, token: hex(32) };
});

const iceServers = [{ urls: ['stun:stun.cloudflare.com:3478'] }];
if (turnHost) {
  iceServers.push({
    urls: [`turn:${turnHost}:3478?transport=udp`, `turn:${turnHost}:3478?transport=tcp`],
    username: 'phonelink',
    credential: turnSecret,
  });
}

mkdirSync(dirname(out), { recursive: true });
writeFileSync(
  out,
  stringify({
    version: 1,
    server: { host: o.docker ? '0.0.0.0' : '127.0.0.1', port: 8080, locale: o.lang },
    admin: { username: o.username, password },
    auth: { apiToken: hex(32) },
    telephony: {
      stateDbPath: o.docker ? '/data/phonelink.db' : '.data/phonelink.db',
      requestTimeoutMs: 15000,
      maxAudioSeconds: 3600,
      offlineNoticeDelayMs: 30000,
      iceServers,
    },
    hosts,
  }),
  { mode: 0o600 }
);
// Validates the file and replaces the plaintext password with a bcrypt hash.
loadConfig(out);
chmodSync(out, 0o600);
if (o.docker && process.getuid?.() === 0) {
  chownSync(out, 1000, 1000); // the container runs as uid 1000
  chownSync(dirname(out), 1000, 1000);
}

say(`\nสร้าง ${out} เรียบร้อย\n`, `\nCreated ${out}\n`);
say('จดข้อมูลนี้เก็บไว้ในที่ปลอดภัย (รหัสผ่านจะไม่แสดงอีก):', 'Store these safely (the password is not shown again):');
say(`  ผู้ใช้หน้าเว็บ : ${o.username}`, `  Web user     : ${o.username}`);
say(`  รหัสผ่าน      : ${password}`, `  Password     : ${password}`);
for (const h of hosts) {
  say(`  แอปโฮสต์ “${h.name}” : hostId = ${h.id}`, `  Host app “${h.name}” : hostId = ${h.id}`);
  say(`                  token  = ${h.token}`, `                  token  = ${h.token}`);
}
if (turnHost) say(`  TURN ${turnHost} : ผู้ใช้ phonelink รหัส ${turnSecret}`, `  TURN ${turnHost} : user phonelink, password ${turnSecret}`);
else say('\n⚠ ยังไม่ได้ตั้ง TURN (--turn-host) เสียงสนทนาจะใช้ไม่ได้ในหลายเครือข่าย', '\n⚠ No TURN server (--turn-host): call audio will fail on many networks');
