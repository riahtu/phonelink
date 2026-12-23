import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { CJK, extractJava, extractScript, walkFiles } from '../scripts/i18n/extract.mjs';
import { MESSAGES as SERVER } from '../server/messages.js';
import { localizePayload, pickLocale, translate } from '../server/i18n.js';

async function loadTs(entry) {
  const dir = mkdtempSync(join(tmpdir(), 'phonelink-ts-'));
  const outfile = join(dir, 'out.mjs');
  await build({ entryPoints: [entry], bundle: true, format: 'esm', outfile, logLevel: 'silent', external: ['react'] });
  return { dir, url: pathToFileURL(outfile).href, outfile };
}

const placeholders = text => (text.match(/\{\d+\}/g) ?? []).sort().join();

function checkCatalog(name, rows) {
  const seen = new Set();
  for (const [source, th, en] of rows) {
    assert.ok(!seen.has(source), `${name}: duplicate entry ${source}`);
    seen.add(source);
    for (const text of [th, en]) {
      assert.ok(text?.trim(), `${name}: empty translation for ${source}`);
      assert.ok(!CJK.test(text), `${name}: untranslated text in "${text}"`);
      assert.equal(placeholders(text), placeholders(source), `${name}: placeholder mismatch in ${source}`);
    }
  }
  return seen;
}

function javaMessages(path) {
  const body = readFileSync(path, 'utf8').split('MESSAGES = {')[1].split('\n    };')[0];
  return body.split('\n').filter(l => l.trim().startsWith('{')).map(l => JSON.parse(`[${l.trim().replace(/^\{|\},$/g, '')}]`));
}

test('every server and Android host error has a Thai and English translation', () => {
  const keys = checkCatalog('server', SERVER);
  for (const file of walkFiles('server', ['.js'])) {
    if (/messages\.js$|index\.js$/.test(file) && file.endsWith('messages.js')) continue;
    for (const text of extractScript(file)) {
      // index.js prints its own trilingual startup hints before a locale is known.
      if (/^(无法启动，配置有误|找不到配置文件)/.test(text)) continue;
      assert.ok(keys.has(text), `${file}: missing translation for ${text}`);
    }
  }
  for (const file of [...walkFiles('bridge', ['.java']), ...walkFiles('host/app/src/main/java', ['.java'])]) {
    for (const text of extractJava(file, /new \w*Exception\(/g)) {
      assert.ok(keys.has(text), `${file}: missing translation for ${text}`);
    }
  }
});

test('every web console string has a Thai and English translation', async () => {
  const { dir, url } = await loadTs('src/lib/messages.ts');
  try {
    const keys = checkCatalog('web', (await import(url)).MESSAGES);
    for (const file of walkFiles('src', ['.ts', '.tsx'])) {
      if (/messages\.ts$|format\.ts$/.test(file)) continue;
      for (const text of extractScript(file)) {
        if (text === '中文') continue; // language name, always shown in its own script
        assert.ok(keys.has(text), `${file}: missing translation for ${text}`);
      }
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('every Android string has a Thai and English translation', () => {
  for (const app of ['client', 'host']) {
    const root = `${app}/app/src/main/java/app/phonelink/${app}`;
    const keys = [...checkCatalog(app, javaMessages(`${root}/I18n.java`))];
    const known = app === 'host' ? [...keys, ...SERVER.map(r => r[0])] : keys;
    for (const file of walkFiles(root, ['.java'])) {
      if (file.endsWith('I18n.java')) continue;
      for (const raw of extractJava(file)) {
        const text = raw.trim();
        // "来电 · " is parsed out of alerts sent by older servers; "已连接" is an internal state prefix.
        if (text === '来电 ·' || text === '已连接') continue;
        assert.ok(
          known.some(k => k === raw || (k.includes('{0}') && k.includes(text))),
          `${file}: missing translation for ${text}`
        );
      }
    }
  }
});

test('translate resolves exact text, nested templates and leaves foreign text alone', () => {
  assert.equal(translate('用户名或密码错误', 'th'), 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง');
  assert.equal(translate('来电 · 未知号码', 'th'), 'สายเข้า · ไม่ทราบเบอร์');
  assert.equal(translate('เครื่องที่ 1 (0812345678) 正在振铃', 'en'), 'เครื่องที่ 1 (0812345678) is ringing');
  assert.equal(translate('中国移动 已离线', 'th'), '中国移动 ออฟไลน์');
  assert.equal(translate('用户名或密码错误', 'zh'), '用户名或密码错误');
  assert.equal(translate(null, 'th'), null);
  assert.equal(pickLocale('fr-FR,th;q=0.9,en;q=0.5', 'zh'), 'th');
  assert.equal(pickLocale('*', 'th'), 'th');
});

test('SMS text is never translated', () => {
  const alert = localizePayload({ t: 'alert', kind: 'sms', title: '新短信 · 1175', body: '未知号码' }, 'th');
  assert.equal(alert.title, 'SMS ใหม่ · 1175');
  assert.equal(alert.body, '未知号码');
  const sms = localizePayload({ ok: true, message: { body: '未授权' } }, 'th');
  assert.equal(sms.message.body, '未授权');
});

test('Thai OTP, number and SMS-length helpers', async () => {
  globalThis.document ??= { documentElement: {}, title: '' };
  globalThis.window ??= {};
  const { dir, url, outfile } = await loadTs('src/lib/format.ts');
  try {
    // react is only needed for the hook, which is not exercised here.
    const code = readFileSync(outfile, 'utf8').replace(/import \{ useSyncExternalStore \} from "react";/, '');
    const f = await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`).catch(() => import(url));
    const otp = f.extractVerificationCode;
    assert.equal(otp('รหัส OTP ของคุณคือ 482913 (Ref: ABCD) ใช้ได้ภายใน 5 นาที'), '482913');
    assert.equal(otp('OTP=739201 <Ref. 4821> โอนเงิน 1500 บาท ห้ามบอกผู้อื่น'), '739201');
    assert.equal(otp('<Ref. 4821> OTP=739201 โอนเงิน 1500.00 บาท'), '739201');
    assert.equal(otp('รหัสยืนยัน 5512 สำหรับเข้าสู่ระบบ'), '5512');
    assert.equal(otp('รหัสผ่านชั่วคราวของท่านคือ 90817263'), '90817263');
    assert.equal(otp('123456 คือรหัส OTP ของคุณ'), '123456');
    assert.equal(otp('Your code is 889900. Do not share it.'), '889900');
    assert.equal(otp('【某银行】验证码：445566，5分钟内有效'), '445566');
    assert.equal(otp('Shopping day ลด 5000 บาท โทร 021234567'), null);
    assert.equal(otp('ยอดเงินเข้า 25000 บาท'), null);

    assert.equal(f.canonicalNumber('+66812345678'), '0812345678');
    assert.equal(f.canonicalNumber('0812345678'), '0812345678');
    assert.equal(f.canonicalNumber('+6621234567'), '021234567');
    assert.equal(f.canonicalNumber('+447700900123'), '+447700900123');
    assert.equal(f.canonicalNumber('AIS'), 'AIS');
    assert.equal(f.isDialable('KBank'), false);
    assert.equal(f.isDialable('1175'), true);

    assert.equal(f.smsParts('ก'.repeat(70)), 1);
    assert.equal(f.smsParts('ก'.repeat(71)), 2);
    assert.equal(f.smsParts('a'.repeat(160)), 1);
    assert.equal(f.smsParts('a'.repeat(161)), 2);
    assert.equal(f.smsParts('[]'.repeat(41)), 2);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
