import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const pages = {
  support: { title: '고객지원', button: '문의 보내기', success: '문의가 접수되었습니다.', next: '담당자가 작성하신 이메일로 답변드립니다.' },
  'delete-account': { title: '계정 삭제 요청', button: '삭제 요청 보내기', success: '삭제 요청이 접수되었습니다.', next: '담당자의 본인 확인 안내가 이메일로 도착합니다. 계정은 본인 확인 후에 삭제됩니다.' },
  terms: { title: '이용약관' },
  privacy: { title: '개인정보처리방침' },
};
const labels = {
  en: { lang: 'en', game: 'Three Kingdoms Hero', support: 'Support', deletion: 'Delete account', terms: 'Terms of Service', privacy: 'Privacy Policy', rates: 'Recruitment rates', owner: 'Representative Hyeon-gyu Lee', prefix: 'en/' },
  ko: { lang: 'ko', game: '삼국 히어로', support: '고객지원', deletion: '계정 삭제', terms: '이용약관', privacy: '개인정보처리방침', rates: '모집 확률', owner: '대표 이현규', prefix: '' },
  ja: { lang: 'ja', game: '三国ヒーロー', support: 'サポート', deletion: 'アカウント削除', terms: 'オンラインアカウント利用規約', privacy: 'プライバシーポリシー', rates: '提供割合', owner: '代表 이현규', prefix: 'ja/' },
  'zh-tw': { lang: 'zh-Hant', game: '三國英雄', support: '客服', deletion: '刪除帳號', terms: '線上帳號服務條款', privacy: '隱私權政策', rates: '招募機率', owner: '代表人 이현규', prefix: 'zh-tw/' },
};
const render = (source, fields) => source.replace(/{{(\w+)}}/g, (_, key) => {
  if (!(key in fields)) throw new Error('Missing game help field ' + key);
  return fields[key];
});

export function buildSamgukHelp(root, dist) {
  const read = name => readFileSync(join(root, 'content/samguk-hero', name + '.html'), 'utf8');
  const layout = read('layout');
  for (const [kind, page] of Object.entries(pages)) {
    const isDeletion = kind === 'delete-account';
    const form = page.button ? render(read('form'), {
      ...page, kind, required: isDeletion ? '' : 'required', email_subject: encodeURIComponent('[삼국 히어로] ' + page.title),
      message_label: isDeletion ? '추가 정보 <small>선택</small>' : '문의 내용 <small>필수</small>',
      delete_consent: isDeletion ? '<label class="check"><input type="checkbox" name="delete_consent" value="yes" required><span>계정과 연결된 데이터의 삭제를 요청하며, 본인 확인과 삭제 후 복구가 불가능하다는 점을 확인했습니다.</span></label>' : '',
    }) : '';
    const scripts = form ? '<script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script><script src="/samguk-hero/help/request.js" defer></script>' : '';
    const dir = join(dist, 'samguk-hero', kind);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'index.html'), render(layout, { ...labels.ko, ...page, content: read(kind), form, scripts }));
  }
  for (const locale of ['ja', 'zh-tw', 'en']) {
    const language = labels[locale];
    for (const kind of ['terms', 'privacy']) {
      const dir = join(dist, 'samguk-hero', locale, kind);
      mkdirSync(dir, { recursive: true });
      const page = render(layout, { ...language, title: language[kind], content: read(locale + '/' + kind), form: '', scripts: '' });
      writeFileSync(join(dir, 'index.html'), page);
    }
  }
}
