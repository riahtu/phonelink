import { useSyncExternalStore } from 'react';
import { MESSAGES } from './messages';

export type Lang = 'th' | 'en' | 'zh';

export const LANGUAGES: Array<{ id: Lang; label: string; html: string }> = [
  { id: 'th', label: 'ไทย', html: 'th' },
  { id: 'en', label: 'English', html: 'en' },
  { id: 'zh', label: '中文', html: 'zh-CN' },
];

const STORAGE_KEY = 'phonelink:lang:v1';
const COLUMN: Record<Lang, number> = { zh: 0, th: 1, en: 2 };
const catalog = new Map(MESSAGES.map(entry => [entry[0], entry]));
const listeners = new Set<() => void>();

function detect(): Lang {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'th' || saved === 'en' || saved === 'zh') return saved;
  } catch {}
  for (const tag of navigator.languages ?? [navigator.language]) {
    const id = tag.slice(0, 2).toLowerCase();
    if (id === 'th' || id === 'en' || id === 'zh') return id;
  }
  return 'th';
}

let current: Lang = detect();

function applyDocument() {
  document.documentElement.lang = LANGUAGES.find(l => l.id === current)?.html ?? 'th';
  document.title = `PhoneLink · ${t('远程电话与短信')}`;
  try {
    window.PhoneLinkNative?.setLanguage?.(current);
  } catch {}
}

/** `msg` is the source text; `{0}`, `{1}`… are filled from `args`. */
export function t(msg: string, ...args: unknown[]): string {
  const text = catalog.get(msg)?.[COLUMN[current]] ?? msg;
  return args.length ? text.replace(/\{(\d+)\}/g, (_, i) => String(args[Number(i)] ?? '')) : text;
}

export const getLang = () => current;

export function setLang(lang: Lang) {
  if (lang === current) return;
  current = lang;
  try {
    localStorage.setItem(STORAGE_KEY, lang);
  } catch {}
  applyDocument();
  for (const fn of listeners) fn();
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

/** Subscribe a component to language changes. */
export function useLang(): Lang {
  return useSyncExternalStore(subscribe, getLang);
}

applyDocument();
