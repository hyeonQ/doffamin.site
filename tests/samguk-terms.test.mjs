import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSamgukHelp } from '../scripts/build-samguk-help.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const dist = mkdtempSync(join(tmpdir(), 'samguk-docs-'));
buildSamgukHelp(root, dist);

// These are the consent hashes the client and server verify for the 2026-12-29 agreement.
const cases = [
  ['en', '485a5e285535b2acbe0da474888ae3f582c0c6cc9d44ff332f8624d7fdf70815', /18/, /<html lang="ko"/],
  ['', '91258f650689091e13921275aa7eabb50edb038ab44b9f3f32fb13b3795401e2', /만 16세/, /만 15세|만 14세 미만의 게임 가입|실제 거주 지역과 연령대를 선택/],
  ['ja', '374402b13586c2645be643cc1a9e206b1dee655a405a9e78364edf406a5de524', /Google Playでは満14歳、App Storeでは満16歳/, /居住地域と年齢区分を選/],
  ['zh-tw', 'ca172f494d2990b29d30b719d80ff48aa73d5461114c5473cbf7e73869e6440d', /Google Play 版須年滿 15 歲，App Store 版須年滿 16 歲/, /請選擇實際居住地與年齡層/],
];
for (const [locale, expected, minimum, retired] of cases) {
  const read = kind => readFileSync(join(dist, 'samguk-hero', locale, kind, 'index.html'), 'utf8');
  test((locale || 'ko') + ' published agreement matches the game including the publisher contact', () => {
    const page = read('terms');
    const body = page.match(/<main><h1>[^<]*<\/h1>([\s\S]*?)<\/main>/)[1]
      .replace(/ · <a href="\/samguk-hero\/[^>]+lang=.+?<\/p>/g, '</p>')
      .replaceAll('<li>', '• ').replaceAll('</li>', '\n')
      .replace(/<[^>]*>/g, '').replaceAll('&amp;', '&').trim();
    const email = page.match(/href="mailto:([^"]+)"/)[1];
    const phone = page.match(/href="tel:[^"]+">([^<]+)/)[1];
    const agreement = body + '\n\ndOFFamin · ' + email + ' · ' + phone;
    assert.equal(createHash('sha256').update(agreement).digest('hex'), expected);
    assert.match(body, minimum);
  });
  test((locale || 'ko') + ' new terms and privacy notice cover the same sign-up procedure', () => {
    for (const kind of ['terms', 'privacy']) {
      const page = read(kind);
      assert.ok(page.includes('datetime="2026-12-29"'));
      assert.ok(!retired.test(page));
      assert.equal((page.match(/<a [^>]*lang=/g) || []).length, 3);
    }
    const privacy = read('privacy');
    assert.ok(privacy.includes('PlayFab') && privacy.includes('Google'));
    if (!locale) {
      assert.ok(privacy.includes('만 16세') && !privacy.includes('만 15세'));
      assert.ok(privacy.includes('기존 보호자') && privacy.includes('다시 확인'));
      assert.ok(privacy.includes('만 16세') && privacy.includes('만 19세'));
    }
  });
}
