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

// These are the consent hashes the client and server verify for the 2026-12-18 agreement.
const cases = [
  ['', '03311e3c8569b802c9523654fdcc7e2d5013db3b9223e7e7655596d3953ad61b', /만 15세/, /만 14세 미만의 게임 가입|실제 거주 지역과 연령대를 선택/],
  ['ja', 'f0466dfda76879732513c43cacaba2d9a8a44f7e5d568fcbd3b079a74d0e9f8c', /Google Playでは満14歳、App Storeでは満16歳/, /居住地域と年齢区分を選/],
  ['zh-tw', 'bc6bc0cc49a2373ba8bcdf2e8ce2f3cf14c9e60bcce6e73ee9f7c6f9cf73fc34', /Google Play 版須年滿 15 歲，App Store 版須年滿 16 歲/, /請選擇實際居住地與年齡層/],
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
      assert.ok(page.includes('datetime="2026-12-18"'));
      assert.ok(!retired.test(page));
      assert.equal((page.match(/<a [^>]*lang=/g) || []).length, 2);
    }
    const privacy = read('privacy');
    assert.ok(privacy.includes('PlayFab') && privacy.includes('Google'));
    if (!locale) {
      assert.ok(privacy.includes('만 15세') && privacy.includes('법정대리인'));
      assert.ok(privacy.includes('만 16세') && privacy.includes('만 19세'));
    }
  });
}
