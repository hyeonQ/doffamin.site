const form = document.getElementById('request');
const error = document.getElementById('error');
const send = form.querySelector('button[type=submit]');
const received = document.getElementById('received');
const requestId = crypto.randomUUID();
const kind = form.dataset.kind;
const expectedReference = 'SG-' + (kind === 'support' ? 'I' : 'D') + '-' + requestId.toUpperCase();

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (send.disabled) return;
  error.hidden = true;
  const data = new FormData(form);
  const fail = text => { error.textContent = text; error.hidden = false; };
  if (!data.get('cf-turnstile-response')) {
    fail('보안 확인을 마친 뒤 다시 눌러 주세요. 확인 창이 열리지 않으면 아래 이메일을 이용해 주세요.');
    return;
  }
  data.set('game_request', kind);
  data.set('request_id', requestId);
  send.disabled = true;
  try {
    const response = await fetch(form.action, { method: 'POST', body: data, signal: AbortSignal.timeout(30000) });
    const result = await response.json();
    if (!response.ok || result.ok !== true || result.reference !== expectedReference) {
      throw new Error(result.error || 'unconfirmed');
    }
    document.getElementById('reference').textContent = result.reference;
    form.reset();
    form.hidden = true;
    received.hidden = false;
    received.focus();
  } catch (cause) {
    if (String(cause.message).startsWith('turnstile')) {
      fail('보안 확인이 만료되었습니다. 다시 확인한 뒤 보내 주세요.');
    } else {
      fail('접수 결과를 확인하지 못했습니다. 다시 보내거나 이메일로 아래 확인번호를 알려 주세요. ' + expectedReference);
    }
    if (window.turnstile) window.turnstile.reset(form.querySelector('.cf-turnstile'));
  } finally {
    send.disabled = false;
  }
});
