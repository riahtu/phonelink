#!/usr/bin/env node
// เครื่องโฮสต์จำลองสำหรับทดลองหน้าเว็บโดยไม่ต้องมีโทรศัพท์ / Simulated host phone (no real calls or SMS).
//   npm run demo-host -- [ws://127.0.0.1:8080] [hostId]        (reads the token from config.yaml)
// Numbers ending in 0 are never answered; every other call is answered after 2 s and plays a tone.
// คำสั่งในเทอร์มินัล: "c" = จำลองสายเข้า, "s" = จำลอง SMS เข้า
import WebSocket from 'ws';
import wrtc from '@roamhq/wrtc';
import { randomUUID } from 'node:crypto';
import { createInterface } from 'node:readline';
import { loadConfig } from '../server/config.js';

const [base = 'ws://127.0.0.1:8080', wantedId] = process.argv.slice(2);
const config = loadConfig(process.env.PHONELINK_CONFIG || 'config.yaml');
const host = config.hosts.find(h => h.id === wantedId) ?? config.hosts[0];
const now = Date.now();
const MIN = 60_000;

const subs = [
  { id: 1, slot: 0, active: true, label: 'AIS', displayName: 'AIS ร้าน', carrierName: 'AIS', iccid: '8966010000000000001', phoneNumber: '+66812345678', phoneAccountId: '1', cellularState: 'in_service', cellularNetworkType: 'NR', signalLevel: 4, signalDbm: -82, imsRegistered: true, imsRegistrationTech: 'lte', iwlanRegistered: false, wifiCallingEnabled: false, wifiCallingRegistered: false },
  { id: 2, slot: 1, active: true, label: 'True', displayName: 'True ส่วนตัว', carrierName: 'TRUE-H', iccid: '8966040000000000002', phoneNumber: '+66891112222', phoneAccountId: '2', cellularState: 'in_service', cellularNetworkType: 'LTE', signalLevel: 3, signalDbm: -97, imsRegistered: true, imsRegistrationTech: 'iwlan', iwlanRegistered: true, wifiCallingEnabled: true, wifiCallingRegistered: true },
  { id: 3, slot: 1, active: false, label: 'eSIM ญี่ปุ่น', displayName: 'eSIM ญี่ปุ่น', carrierName: '', iccid: '8981100000000000003', phoneNumber: '+819012345678', phoneAccountId: null, cellularState: 'inactive' },
];
let smsId = 5;
const messages = [
  { id: 1, number: '+66861234567', body: 'พรุ่งนี้ช่างเข้าไปติดตั้งตู้ชาร์จตอน 10 โมงนะครับ', date: now - 1500 * MIN, type: 1, subscriptionId: 1 },
  { id: 2, number: '0861234567', body: 'รับทราบครับ เดี๋ยวเตรียมที่จอดรถไว้ให้', date: now - 1490 * MIN, type: 2, subscriptionId: 1 },
  { id: 3, number: 'AIS', body: 'แพ็กเกจของคุณจะต่ออายุวันที่ 1 ม.ค. ยอดชำระ 599 บาท', date: now - 180 * MIN, type: 1, subscriptionId: 1 },
  { id: 4, number: 'KBank', body: 'รหัส OTP ของคุณคือ 482913 (Ref: XKPD) ใช้ได้ภายใน 5 นาที ห้ามบอกผู้อื่น', date: now - 6 * MIN, type: 1, subscriptionId: 2 },
  { id: 5, number: '+66861234567', body: 'ติดตั้งเสร็จแล้วครับ รบกวนตรวจงานด้วยครับ', date: now - 2 * MIN, type: 1, subscriptionId: 1 },
];
const idle = { state: 'idle', number: '', phase: 'idle', precise: true, foreground: 'idle', background: 'idle', ringing: 'idle', subscriptionId: null };
let call = { ...idle, at: now };
let timer = null;

const ws = new WebSocket(`${base.replace(/^http/, 'ws')}/ws/host`);
const send = value => ws.readyState === 1 && ws.send(JSON.stringify({ v: 2, ...value }));
const event = (name, data) => send({ t: 'event', event: name, eventId: randomUUID(), data });
function setCall(state, phase, patch = {}) {
  call = { ...call, state, phase, foreground: phase === 'incoming' ? 'idle' : phase, ringing: phase === 'incoming' ? 'incoming' : 'idle', at: Date.now(), ...patch };
  event('call', call);
}
const hangup = () => {
  clearTimeout(timer);
  setCall('idle', 'idle', { ...idle, disconnectCause: 3 });
};

let pc = null;
let pump = null;
const candidates = [];
async function answerOffer({ sdp, iceServers }) {
  pc = new wrtc.RTCPeerConnection({ iceServers });
  const source = new wrtc.nonstandard.RTCAudioSource();
  pc.onicecandidate = e => e.candidate && send({ t: 'candidate', candidate: e.candidate.toJSON() });
  await pc.setRemoteDescription({ type: 'offer', sdp });
  const track = source.createTrack();
  pc.addTrack(track, new wrtc.MediaStream([track]));
  await pc.setLocalDescription(await pc.createAnswer());
  send({ t: 'answer', sdp: pc.localDescription.sdp });
  for (const c of candidates.splice(0)) await pc.addIceCandidate(c);
  let n = 0;
  pump = setInterval(() => {
    const samples = new Int16Array(160);
    if (call.phase === 'active') for (let i = 0; i < 160; i++) samples[i] = 5000 * Math.sin((2 * Math.PI * 440 * (n + i)) / 16000);
    n += 160;
    source.onData({ samples, sampleRate: 16000, bitsPerSample: 16, channelCount: 1, numberOfFrames: 160 });
  }, 10);
}

const ops = {
  status: () => ({
    call,
    subscriptions: subs,
    highestSmsId: smsId,
    battery: { level: 86, charging: true, plugged: true, full: false, temperatureC: 31.5 },
    switchCapability: { method: 'stk_ui', available: true, locked: false, reason: '支持受保护 STK 界面切卡' },
  }),
  history: ({ afterId = 0, beforeId = Infinity, limit = 100 }) => ({
    messages: messages.filter(m => m.id > afterId && m.id < beforeId).slice(0, limit),
    nextId: 0,
  }),
  send: ({ number, body, subscriptionId }, id) => {
    const parts = Math.ceil(body.length / 67);
    messages.push({ id: ++smsId, number, body, date: Date.now(), type: 2, subscriptionId: subscriptionId ?? 1 });
    for (let part = 0; part < parts; part++) {
      setTimeout(() => event('sms_status', { id, phase: 'sent', part, parts, resultCode: -1 }), 600 + part * 100);
      setTimeout(() => event('sms_status', { id, phase: 'delivered', part, parts, resultCode: -1, deliveryStatus: 0 }), 1500 + part * 100);
    }
    return { accepted: true, parts };
  },
  dial: ({ number, subscriptionId }) => {
    setCall('offhook', 'dialing', { number, subscriptionId: subscriptionId ?? 1 });
    timer = setTimeout(() => {
      setCall('offhook', 'alerting');
      if (!number.endsWith('0')) timer = setTimeout(() => setCall('offhook', 'active'), 1500);
    }, 500);
    return { accepted: true };
  },
  answer: () => (setCall('offhook', 'active'), { accepted: true }),
  hangup: () => (hangup(), { accepted: true }),
  media_prepare: () => ({ ready: true }),
  media_stop: () => ({ stopped: true }),
  switch_profile: async ({ expectedIccid, slot }) => {
    await new Promise(r => setTimeout(r, 4000));
    for (const s of subs) {
      if (s.iccid === expectedIccid) Object.assign(s, { active: true, slot, phoneAccountId: String(s.id), cellularState: 'in_service', cellularNetworkType: 'LTE', signalLevel: 3, signalDbm: -99, imsRegistered: true });
      else if (s.slot === slot) Object.assign(s, { active: false, phoneAccountId: null, cellularState: 'inactive', imsRegistered: false, wifiCallingRegistered: false });
    }
    return { matched: true };
  },
};

ws.on('open', () => send({ t: 'auth', hostId: host.id, token: host.token }));
ws.on('message', async raw => {
  const msg = JSON.parse(raw);
  if (msg.t === 'welcome') console.log(`เครื่องโฮสต์จำลอง “${host.name}” ออนไลน์แล้ว (c = สายเข้า, s = SMS เข้า, Ctrl+C = ออก)`);
  if (msg.t === 'offer') await answerOffer(msg);
  if (msg.t === 'candidate') pc?.remoteDescription ? await pc.addIceCandidate(msg.candidate) : candidates.push(msg.candidate);
  if (msg.t !== 'request') return;
  try {
    if (!ops[msg.op]) throw new Error(`Unsupported ${msg.op}`);
    send({ t: 'result', id: msg.id, ok: true, data: await ops[msg.op](msg.args ?? {}, msg.id) });
  } catch (error) {
    send({ t: 'result', id: msg.id, ok: false, error: error.message });
  }
});
ws.on('error', error => console.error(error.message));
ws.on('close', () => {
  clearInterval(pump);
  console.log('หลุดการเชื่อมต่อจากเซิร์ฟเวอร์');
  process.exit(0);
});

createInterface({ input: process.stdin }).on('line', line => {
  if (line.trim() === 'c') setCall('ringing', 'incoming', { number: '0861234567', subscriptionId: 1 });
  if (line.trim() === 's') {
    const row = { id: ++smsId, number: 'KBank', body: `รหัส OTP ของคุณคือ ${100000 + (Date.now() % 899999)} ใช้ได้ภายใน 5 นาที`, date: Date.now(), type: 1, subscriptionId: 2 };
    messages.push(row);
    event('sms', row);
  }
});
