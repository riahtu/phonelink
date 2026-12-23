// Business code keeps throwing the original Chinese source messages (also produced by the Android host);
// they are translated once, at the HTTP / WebSocket boundary, for the locale of each client.
import { MESSAGES } from './messages.js';

export const LOCALES = ['th', 'en', 'zh'];
const CJK = /[\u3400-\u9fff]/;
const COLUMN = { th: 1, en: 2 };

const exact = new Map();
const templates = [];
for (const entry of MESSAGES) {
  if (!entry[0].includes('{0}')) {
    exact.set(entry[0], entry);
    continue;
  }
  const pattern = entry[0]
    .split(/\{\d+\}/)
    .map(s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('([\\s\\S]*?)');
  templates.push({ entry, re: new RegExp(`^${pattern}$`), weight: entry[0].replace(/\{\d+\}/g, '').length });
}
// The most specific template wins ("{0} 已恢复在线" before a shorter one).
templates.sort((a, b) => b.weight - a.weight);

/** Translate one server message. Unknown text (carrier names, SMS senders, ...) is returned unchanged. */
export function translate(text, locale) {
  const column = COLUMN[locale];
  if (!column || typeof text !== 'string' || !CJK.test(text)) return text;
  const hit = exact.get(text);
  if (hit) return hit[column];
  for (const { entry, re } of templates) {
    const match = re.exec(text);
    if (!match) continue;
    return entry[column].replace(/\{(\d+)\}/g, (_, i) => translate(match[Number(i) + 1], locale));
  }
  return text;
}

/** `th-TH,th;q=0.9,en;q=0.8` -> `th`. Falls back when nothing supported is listed. */
export function pickLocale(value, fallback = 'zh') {
  if (typeof value !== 'string') return fallback;
  for (const part of value.slice(0, 200).split(',')) {
    const tag = part.trim().slice(0, 2).toLowerCase();
    if (LOCALES.includes(tag)) return tag;
  }
  return fallback;
}

export function localizeHost(host, locale) {
  if (!host || typeof host !== 'object') return host;
  const next = { ...host, error: translate(host.error, locale) };
  if (host.switchCapability) {
    next.switchCapability = { ...host.switchCapability, reason: translate(host.switchCapability.reason, locale) };
  }
  return next;
}

/** Localize only known system-text fields; SMS bodies and numbers are never touched. */
export function localizePayload(payload, locale) {
  if (!COLUMN[locale] || !payload || typeof payload !== 'object') return payload;
  const next = { ...payload };
  for (const key of ['error', 'message', 'detail']) {
    if (typeof next[key] === 'string') next[key] = translate(next[key], locale);
  }
  if (next.host) next.host = localizeHost(next.host, locale);
  if (Array.isArray(next.hosts)) next.hosts = next.hosts.map(h => localizeHost(h, locale));
  if (next.t === 'alert') {
    next.title = translate(next.title, locale);
    if (next.kind !== 'sms') next.body = translate(next.body, locale);
  }
  return next;
}

export function sendLocalized(ws, payload) {
  ws.send(JSON.stringify(localizePayload(payload, ws.locale)));
}
