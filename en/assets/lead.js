/* חלון "Leave your details" לכל שירות (28.11.2026).
   כל קישור או כפתור עם data-lead="Service name" פותח חלון קטן: שם, טלפון, ומה צריך.
   השליחה הולכת לאותו סקריפט לידים של הטופס הראשי (גיליון + מייל למאיר), עם שם השירות בשדה product.
   "Received" רק אחרי תשובה 2xx וגם success:true. כל כשל: הודעת כשל + וואטסאפ עם אותם פרטים.
   קישור עם href אמיתי נשאר קישור לגוגל ולמי שאין לו JS; כאן הלחיצה נעצרת ופותחת את החלון. */
(function () {
  var LEADS_URL = 'https://script.google.com/macros/s/AKfycbwYeWvF6HfrWjmJeVGk4srgwOFDBB7sRDx-_cNvwoZAN_U41es1r4AU2m26iiFBJfflcw/exec';
  var WA_BASE = 'https://wa.me/972546500795?text=';
  var css = ''
    + '.ld{position:fixed;inset:0;z-index:2000;display:none;align-items:center;justify-content:center;padding:16px;background:rgba(17,19,26,.55)}'
    + '.ld.on{display:flex}'
    + '.ld .form{width:100%;max-width:440px;max-height:calc(100dvh - 32px);overflow:auto}'
    + '.ld h2{font-family:var(--head);font-weight:800;font-size:1.35rem;line-height:1.2;letter-spacing:-.02em;color:var(--ink);padding-inline-end:40px}'
    + '.ld .ld-sub{font-size:.95rem;color:var(--fg-2);margin-top:-6px}'
    + '.ld textarea{width:100%;min-height:84px;padding:12px 16px;border:1.5px solid var(--line-2);border-radius:14px;background:var(--bg);font:inherit;font-size:1rem;color:var(--ink);resize:vertical}'
    + '.ld textarea:focus{outline:3px solid var(--blue);outline-offset:1px;border-color:var(--blue);background:#fff}'
    + '.ld .ld-x{position:absolute;top:12px;inset-inline-end:12px;width:44px;height:44px;border:0;border-radius:50%;background:var(--bg);color:var(--ink);font-size:1.4rem;line-height:1;cursor:pointer}'
    + '.ld .ld-more{font-size:.9rem;font-weight:700;color:var(--blue);text-decoration:underline;text-underline-offset:5px}'
    + '.ld .ok.show,.ld .err.show{display:block}'
    + '@media (max-width:560px){.ld{align-items:flex-end;padding:0}.ld .form{max-width:none;border-radius:22px 22px 0 0;max-height:92dvh;padding-bottom:calc(20px + env(safe-area-inset-bottom))}}'
    + 'html.ld-open{overflow:hidden}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  var box = document.createElement('div');
  box.className = 'ld'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'ld-h');
  box.innerHTML = ''
    + '<form class="form" novalidate>'
    + '<button type="button" class="ld-x" aria-label="Close">×</button>'
    + '<h2 id="ld-h"></h2>'
    + '<p class="ld-sub">Name and phone, and Meir will get back to you within one business day with all the information.</p>'
    + '<input type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;inset-inline-start:0;top:0;width:1px;height:1px;opacity:0;pointer-events:none;overflow:hidden">'
    + '<div class="field"><label for="ld-name">Name</label><input type="text" id="ld-name" name="name" placeholder="What\'s your name?" required autocomplete="name"></div>'
    + '<div class="field"><label for="ld-phone">Phone (WhatsApp)</label><input type="tel" id="ld-phone" name="phone" placeholder="050-0000000" required autocomplete="tel"></div>'
    + '<div class="field"><label for="ld-goal">What\'s the business, and what do you need? (optional)</label><textarea id="ld-goal" name="goal" placeholder="' + String(window.LD_EXAMPLE || 'For example: a clinic, want a website with appointment booking').replace(/[<>"&]/g, '') + '"></textarea></div>'
    + '<div class="err ld-val" id="ld-val" role="alert"></div>'
    + '<button type="submit" class="btn acc">Get more information →</button>'
    + '<div class="alt"><span>Your details stay with Meir only.</span><a href="#" target="_blank" rel="noopener" class="ld-wa">Or go straight to WhatsApp</a></div>'
    + '<a href="#" class="ld-more" hidden>All the details about the service →</a>'
    + '<div class="ok" role="status">Got it. Meir will get back to you within one business day.<br><a href="#" target="_blank" rel="noopener">Or message me on WhatsApp now</a></div>'
    + '<div class="err" role="alert">The form didn\'t go through, and your details didn\'t arrive. Send them on WhatsApp, in one click:<br><a href="#" target="_blank" rel="noopener">Send on WhatsApp</a></div>'
    + '</form>';
  document.body.appendChild(box);

  var form = box.querySelector('form'), h = box.querySelector('#ld-h'), more = box.querySelector('.ld-more');
  var ok = box.querySelector('.ok'), er = box.querySelector('.err:not(.ld-val)'), waAlt = box.querySelector('.ld-wa');
  var val = box.querySelector('.ld-val');
  var btn = form.querySelector('button[type="submit"]'), btnTxt = btn.innerHTML;
  var product = '', lastFocus = null;
  function v(n) { return (form.elements[n].value || '').trim(); }
  function waMsg() {
    var n = v('name'), g = v('goal');
    return 'Hi Meir, ' + (n ? 'I\'m ' + n + '. ' : '') + 'I saw on the site: ' + product + '. ' + (g ? g : 'My business: ');
  }
  // 31.12.2026: הודעת בדיקה בתוך החלון (role="alert") במקום alert()
  function invalid(field, msg) {
    var el = form.elements[field];
    val.textContent = msg; val.classList.add('show');
    el.setAttribute('aria-invalid', 'true'); el.setAttribute('aria-describedby', 'ld-val'); el.focus();
    val.scrollIntoView({ block: 'nearest' });
  }
  function valid() {
    val.classList.remove('show'); val.textContent = '';
    ['name', 'phone'].forEach(function (n) { form.elements[n].removeAttribute('aria-invalid'); form.elements[n].removeAttribute('aria-describedby'); });
  }
  function ev(name, p) { try { if (window.gtag) gtag('event', name, p); } catch (_) {} }

  function open(prod, href) {
    product = prod; lastFocus = document.activeElement;
    h.textContent = prod === 'General inquiry' ? 'Want to hear more?' : 'Want to hear more about ' + prod + '?';
    ok.classList.remove('show'); er.classList.remove('show'); valid(); btn.disabled = false; btn.innerHTML = btnTxt;
    var here = href && href.replace(/#.*$/, '') === location.pathname;
    if (href && href.charAt(0) === '/' && !here) { more.href = href; more.hidden = false; } else { more.hidden = true; }
    box.classList.add('on'); document.documentElement.classList.add('ld-open');
    setTimeout(function () { form.elements.name.focus(); }, 30);
    ev('lead_modal_open', { product: prod, page: location.pathname });
  }
  function close() {
    box.classList.remove('on'); document.documentElement.classList.remove('ld-open');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  window.openLead = open;

  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-lead]');
    if (!t || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    open(t.getAttribute('data-lead'), t.getAttribute('href'));
  });
  box.addEventListener('click', function (e) { if (e.target === box) close(); });
  box.querySelector('.ld-x').addEventListener('click', close);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && box.classList.contains('on')) close(); });
  ['name', 'phone'].forEach(function (n) { form.elements[n].addEventListener('input', valid); });
  waAlt.addEventListener('click', function () { this.href = WA_BASE + encodeURIComponent(waMsg()); });

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    ok.classList.remove('show'); er.classList.remove('show'); valid();
    var data = { name: v('name'), phone: v('phone'), biz: '', goal: v('goal'), website: v('website'), product: product, source: location.pathname + (location.search || '') + ' (inquiry window)' };
    if (!data.name) { invalid('name', 'Just your name and phone, and I\'ll get back to you.'); return; }
    var raw = data.phone.replace(/[\s().-]/g, ''), ph = raw.replace(/^(\+|00)?972/, '0');  // 13.12.2026: גם +972 / 972 / 00972 ורווחים
    var intl = document.documentElement.lang === 'en' && /^\+\d{7,15}$/.test(raw);  // 31.12.2026: בדף האנגלי גם מספר בינלאומי, + ואחריו 7 עד 15 ספרות
    if (!intl && !/^0(5\d{8}|7\d{8}|[23489]\d{7})$/.test(ph)) { invalid('phone', 'The phone number doesn\'t look right. For a number outside Israel, start with + and the country code.'); return; }
    var wa = WA_BASE + encodeURIComponent(waMsg());
    btn.disabled = true; btn.textContent = 'Sending…';
    try {
      var res = await fetch(LEADS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(data) });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      var j = await res.json();
      if (!j || j.success !== true) throw new Error((j && j.error) || 'error');
      ev('generate_lead', { method: 'modal', product: product, page: location.pathname });
      try { if (window.fbq) fbq('track', 'Lead', { content_name: product }); } catch (_) {}
      ok.querySelector('a').href = wa; ok.classList.add('show'); form.reset(); btn.textContent = 'Sent'; ok.scrollIntoView({ block: 'nearest' });
    } catch (err) {
      btn.disabled = false; btn.innerHTML = btnTxt; er.querySelector('a').href = wa; er.classList.add('show'); er.scrollIntoView({ block: 'nearest' });
    }
  });
})();
