import { getLang, t } from './i18n';

export function formatRelativeTime(ts: number): string {
  if (!ts || !Number.isFinite(ts)) return '';
  const now = new Date();
  const d = new Date(ts);
  const diffMs = now.getTime() - d.getTime();
  if (diffMs >= 0 && diffMs < 60_000) return t('刚刚');
  if (diffMs >= 0 && diffMs < 3_600_000) return t('{0} 分钟前', Math.floor(diffMs / 60_000));

  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfTarget = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const dayDiff = Math.round((startOfToday - startOfTarget) / 86_400_000);

  if (dayDiff === 0) return `${hh}:${mm}`;
  if (dayDiff === 1) return t('昨天 {0}:{1}', hh, mm);
  const zh = getLang() === 'zh';
  const thisYear = d.getFullYear() === now.getFullYear();
  if (zh) {
    const date = `${d.getMonth() + 1}/${d.getDate()}`;
    return thisYear ? `${date} ${hh}:${mm}` : `${d.getFullYear()}/${date}`;
  }
  // Thai uses the Buddhist calendar year (th-TH default), e.g. "23 ธ.ค. 2569".
  const locale = getLang() === 'th' ? 'th-TH' : 'en-GB';
  const date = d.toLocaleDateString(locale, { day: 'numeric', month: 'short', ...(thisYear ? {} : { year: 'numeric' }) });
  return thisYear ? `${date} ${hh}:${mm}` : date;
}

/** Same Thai contact written as 08x… and +668x… collapses to one key; other numbers are unchanged. */
export function canonicalNumber(number: string | null | undefined): string {
  const clean = number?.trim() ?? '';
  const thai = /^\+?66([1-9]\d{7,8})$/.exec(clean);
  return thai ? `0${thai[1]}` : clean;
}

export function isDialable(number: string): boolean {
  return /^\+?[0-9]{3,20}$/.test(number.trim());
}

const GSM7 = /^[@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !"#¤%&'()*+,\-./0-9:;<=>?¡A-ZÄÖÑÜ§¿a-zäöñüà^{}\\[~\]|€]*$/;

/** Billed SMS parts: Thai text is UCS-2, so one part holds 70 characters instead of 160. */
export function smsParts(text: string): number {
  if (!text) return 0;
  if (GSM7.test(text)) {
    const units = text.length + (text.match(/[\^{}\\[~\]|€]/g)?.length ?? 0);
    return units <= 160 ? 1 : Math.ceil(units / 153);
  }
  return text.length <= 70 ? 1 : Math.ceil(text.length / 67);
}

const CODE_WORDS =
  '验证码|校验码|动态码|动态密码|确认码|安全码|口令|รหัสยืนยัน|รหัสผ่าน|รหัสลับ|รหัส|\\bcode\\b|otp|passcode|\\bpin\\b';
const CODE_HINT = new RegExp(`${CODE_WORDS}|verify|verification`, 'i');
const CODE_PATTERNS = [
  // "รหัส OTP ของคุณคือ 123456", "OTP = 123456", "验证码：123456", "code is 123456"
  new RegExp(
    `(?:${CODE_WORDS})[^0-9\\n]{0,4}(?:ของคุณ|ของท่าน|สำหรับ|เพื่อ|for|your)?[^0-9\\n]{0,40}?(?:คือ|เป็น|为|是|is|[:：=])\\s*[「【<\\["'(\\s]*([0-9]{4,8})(?![0-9])`,
    'i'
  ),
  new RegExp(`(?:${CODE_WORDS})(?:\\s*(?:otp|pin|code))?\\s*[「【<\\["'(\\s]*([0-9]{4,8})(?![0-9])`, 'i'),
  // "123456 คือรหัส OTP", "123456 is your code"
  /(?<![0-9+])([0-9]{4,8})(?![0-9])(?=[^0-9]{0,24}(?:验证码|校验码|动态码|有效|รหัส|\bcode\b|otp))/i,
  // Last resort: a lone number that is not a reference, an amount, a phone number or a short link.
  /(?<!(?:ref|เลขอ้างอิง|อ้างอิง|โทร|call)[^0-9]{0,6})(?<![0-9+./,-])([0-9]{4,8})(?![0-9])(?!\s*(?:บาท|baht|thb|元|นาที))(?![-/.,][0-9])/i,
];

export function extractVerificationCode(body: string): string | null {
  if (!body || !CODE_HINT.test(body)) return null;
  for (const re of CODE_PATTERNS) {
    const m = body.match(re);
    if (m?.[1]) return m[1];
  }
  return null;
}

export async function copyText(text: string): Promise<boolean> {
  if (!text) return false;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}
