// Shared site helpers: Supabase client, visit tracking, lead sending, cookie banner.
// Works without Supabase too: then nothing is tracked and BR.ok is false.
// Tracking is anonymous: a random id per browser tab (sessionStorage), no names, no IP address stored.
(function () {
  const C = window.BRANTSY_CONFIG || {};
  const ok = !!(C.supabaseUrl && C.supabaseAnonKey && window.supabase);
  let db = null;
  try { if (ok) db = window.supabase.createClient(C.supabaseUrl, C.supabaseAnonKey, { auth: { persistSession: false } }); } catch (e) { db = null; }

  const ss = {
    get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }
  };
  const ls = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  const cut = (v, n) => String(v == null ? '' : v).slice(0, n);
  const q = new URLSearchParams(location.search);
  const debug = q.has('trk');
  // Visitor's choice from the cookie banner: 'yes', 'no' or null (not answered yet). Shared by every page on this address.
  // The choice is also kept in a cookie for every *.brantsy.com address, so brantsy.com and studio.brantsy.com ask only once
  const shared = /(^|\.)brantsy\.com$/.test(location.hostname);
  const ckGet = () => { const m = document.cookie.match(/(?:^|; )br_consent=(yes|no)/); return m ? m[1] : null; };
  const ckSet = v => { if (shared) try { document.cookie = 'br_consent=' + v + '; domain=brantsy.com; path=/; max-age=31536000; SameSite=Lax; Secure'; } catch (e) {} };
  // br_all marks a choice made since Dec 30, when the text began to name all three sites: only then interiors.brantsy.com counts without asking again
  const allSet = v => { if (shared) try { document.cookie = 'br_all=' + (v === 'yes' ? '1' : '') + '; domain=brantsy.com; path=/; max-age=' + (v === 'yes' ? 31536000 : 0) + '; SameSite=Lax; Secure'; } catch (e) {} };
  // The cookie holds the newest choice made on any of the sites; this site's own copy may be older
  let consent = (shared ? ckGet() : null) || ls.get('br_consent');
  if (consent && shared && !ckGet()) ckSet(consent);
  if (consent && ls.get('br_consent') !== consent) ls.set('br_consent', consent);
  // Nothing is sent until the visitor taps Accept; until then events wait here, and Decline throws them away.
  const allowed = () => consent === 'yes';
  const pending = [];

  // Where the visitor came from. Paid ad links carry utm_* (utm_medium=paid). Meta adds fbclid to every tapped link,
  // free posts and stories too, so fbclid alone is logged as a free Instagram or Facebook visit (no medium, no campaign).
  let utm = {};
  try { utm = JSON.parse(ss.get('br_utm') || '{}') || {}; } catch (e) { utm = {}; }
  if (q.get('utm_source') || q.get('utm_campaign') || q.get('fbclid')) {
    utm = {
      s: cut(q.get('utm_source') || (q.get('fbclid') ? (/instagram/i.test(document.referrer + ' ' + navigator.userAgent) ? 'instagram' : 'facebook') : ''), 100),
      c: cut(q.get('utm_campaign'), 100),
      m: cut(q.get('utm_medium'), 100),
      t: cut(q.get('utm_content'), 100)
    };
    ss.set('br_utm', JSON.stringify(utm));
  }

  let sid = ss.get('br_sid');
  if (!sid) { sid = Math.random().toString(36).slice(2, 12) + Date.now().toString(36).slice(-4); ss.set('br_sid', sid); }
  const ref = cut(document.referrer, 300);
  // Visitor number: a random number kept in this browser (shared by both brantsy.com sites) once the visitor taps Accept,
  // so someone who comes back is counted as the same person. Decline removes it. It goes in front of the visit number.
  let VID = '';
  const vGet = () => { let c = ''; try { c = (document.cookie.match(/(?:^|; )br_vid=([a-z0-9]{10})(?:;|$)/) || [])[1] || ''; } catch (e) {} const l = ls.get('br_vid') || ''; return c || (/^[a-z0-9]{10}$/.test(l) ? l : ''); };
  const vSet = v => { ls.set('br_vid', v); if (shared) try { document.cookie = 'br_vid=' + v + '; domain=brantsy.com; path=/; max-age=63072000; SameSite=Lax; Secure'; } catch (e) {} };
  const vDel = () => { VID = ''; try { localStorage.removeItem('br_vid'); } catch (e) {} if (shared) try { document.cookie = 'br_vid=; domain=brantsy.com; path=/; max-age=0; SameSite=Lax; Secure'; } catch (e) {} };
  function vid() {
    if (VID) return VID;
    VID = vGet() || (Math.random().toString(36).slice(2, 7) + Date.now().toString(36).slice(-5) + '0000000000').slice(0, 10);
    vSet(VID);
    return VID;
  }

  // ── Device details, read once from the browser (no network calls) ──
  const ua = navigator.userAgent || '';
  const touchMac = /Macintosh/.test(ua) && navigator.maxTouchPoints > 1; // iPad asking for the desktop site
  const ver = re => { const m = ua.match(re); return m ? m[1] : ''; };
  function browserName() {
    const list = [
      [/FBAN|FBAV|FB_IAB/, 'Facebook app'], [/Instagram/, 'Instagram app'], [/BytedanceWebview|musical_ly|TikTok/, 'TikTok app'],
      [/Messenger|FBMS/, 'Messenger app'], [/Telegram/, 'Telegram app'], [/WhatsApp/, 'WhatsApp app'], [/\bLine\//, 'LINE app'],
      [/EdgA?\/(\d+)|EdgiOS\/(\d+)|Edg\/(\d+)/, 'Edge'], [/OPR\/(\d+)|OPiOS\/(\d+)/, 'Opera'], [/SamsungBrowser\/(\d+)/, 'Samsung Internet'],
      [/YaBrowser\/(\d+)/, 'Yandex'], [/CriOS\/(\d+)/, 'Chrome'], [/FxiOS\/(\d+)/, 'Firefox'], [/Firefox\/(\d+)/, 'Firefox'],
      [/Chrome\/(\d+)/, 'Chrome'], [/Version\/(\d+)[.\d]* .*Safari/, 'Safari']
    ];
    for (const [re, name] of list) {
      const m = ua.match(re);
      if (m) { const v = m.slice(1).find(Boolean); return v ? name + ' ' + v : name; }
    }
    return /Safari/.test(ua) ? 'Safari' : 'Other';
  }
  function osName() {
    if (/iPhone|iPod/.test(ua)) return ('iOS ' + ver(/OS (\d+[_\d]*)/).replace(/_/g, '.')).trim();
    if (touchMac) return 'iPadOS';
    if (/iPad/.test(ua)) return ('iPadOS ' + ver(/OS (\d+[_\d]*)/).replace(/_/g, '.')).trim();
    if (/Android/.test(ua)) return ('Android ' + ver(/Android ([\d.]+)/)).trim();
    if (/Windows NT 10/.test(ua)) return 'Windows 10/11';
    if (/Windows/.test(ua)) return 'Windows';
    if (/CrOS/.test(ua)) return 'ChromeOS';
    if (/Mac OS X/.test(ua)) return 'macOS';
    if (/Linux/.test(ua)) return 'Linux';
    return 'Other';
  }
  const tablet = /iPad/.test(ua) || touchMac || (/Android/.test(ua) && !/Mobile/.test(ua));
  const phone = !tablet && (/Mobi|iPhone|iPod|Android/.test(ua) || matchMedia('(max-width: 760px) and (pointer: coarse)').matches);
  function modelName() {
    if (/iPhone/.test(ua)) return 'iPhone';
    if (/iPad/.test(ua) || touchMac) return 'iPad';
    if (/Android/.test(ua)) {
      const m = ua.match(/Android [\d.]+; (?:[a-z]{2}[-_][A-Za-z]{2}; )?([^;)]+?)(?: Build\/|\))/);
      const name = m ? m[1].trim() : '';
      return name && name !== 'K' ? name : (tablet ? 'Android tablet' : 'Android phone');
    }
    if (/Macintosh/.test(ua)) return 'Mac';
    if (/Windows/.test(ua)) return 'Windows PC';
    if (/CrOS/.test(ua)) return 'Chromebook';
    return phone ? 'Phone' : 'Computer';
  }
  let tz = '';
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
  const D = {
    browser: cut(browserName(), 60), os: cut(osName(), 60), model: cut(modelName(), 80),
    device: tablet ? 'tablet' : phone ? 'mobile' : 'desktop',
    screen: cut(`${screen.width}x${screen.height}@${Math.round((devicePixelRatio || 1) * 100) / 100}`, 40),
    viewport: cut(`${innerWidth}x${innerHeight}`, 20),
    lang: cut(navigator.language || '', 40), tz: cut(tz, 60)
  };
  // Chrome on Android hides the phone model in the user agent; ask the browser for it (no network)
  const ready = (async () => {
    try {
      const ch = navigator.userAgentData;
      if (!ch || !ch.getHighEntropyValues) return;
      const h = await Promise.race([ch.getHighEntropyValues(['model', 'platformVersion']), new Promise(r => setTimeout(() => r(null), 400))]);
      if (!h) return;
      if (h.model) D.model = cut(h.model, 80);
      if (/Windows/.test(D.os) && h.platformVersion) D.os = parseInt(h.platformVersion, 10) >= 13 ? 'Windows 11' : 'Windows 10';
    } catch (e) {}
  })();

  // brantsy.com and studio.brantsy.com are logged under the same page names as the old github.io paths
  const sitePath = (h, p) => (h === 'studio.brantsy.com' ? '/brantsy-studio' : (h === 'brantsy.com' || h === 'www.brantsy.com') ? '/brantsy' : '') + p;
  // Before the database has the new columns, fall back to the old, smaller row
  let legacy = false;
  const oldDevice = matchMedia('(max-width: 760px)').matches ? 'mobile' : 'desktop';
  const isColumnError = e => e && (e.code === 'PGRST204' || e.code === '42703' || e.code === '23514' || /column|violates check/i.test(e.message || ''));
  function rowFor(type, label, extra) {
    const base = {
      session: (consent === 'yes' ? vid() + '-' : '') + sid, type, page: cut(sitePath(location.hostname, location.pathname), 200), label: cut(label, 120),
      referrer: ref, utm_source: utm.s || '', utm_campaign: utm.c || ''
    };
    if (legacy) return Object.assign(base, { device: oldDevice });
    return Object.assign(base, D, { utm_medium: utm.m || '', utm_content: utm.t || '' }, extra || {});
  }
  function note(msg) {
    if (!debug) return;
    let el = document.getElementById('br-trk');
    if (!el) { el = document.createElement('div'); el.id = 'br-trk'; el.style.cssText = 'position:fixed;left:8px;top:8px;z-index:99999;background:#111;color:#0f0;font:12px/1.4 monospace;padding:6px 8px;max-width:90vw;white-space:pre-wrap'; document.body.appendChild(el); }
    el.textContent += msg + '\n';
  }

  let seen = false; // was this page open saved? After a Decline changed to Accept it still has to be
  async function track(type, label, extra) {
    if (consent === 'no') return;
    if (type === 'view' && allowed()) seen = true;
    if (allowed()) pxEvent(type, label, extra);
    if (!db) return;
    if (!allowed()) { if (pending.length < 50 && type !== 'leave') pending.push([type, label, extra]); return; }
    await ready;
    if (legacy && type === 'leave') return;
    let { error } = await db.from('events').insert(rowFor(type, label, extra));
    if (error && !legacy && isColumnError(error)) {
      legacy = true;
      if (type === 'leave') { note('leave: skipped (database not updated yet)'); return; }
      ({ error } = await db.from('events').insert(rowFor(type, label, extra)));
    }
    note(type + ': ' + (error ? 'error ' + (error.code || '') + ' ' + error.message : 'saved' + (legacy ? ' (old columns only)' : ' (all details)')));
  }

  // ── Time on page and scroll depth, sampled once a second (light on iPhone) ──
  let maxScroll = 0, shown = 0, since = document.visibilityState === 'visible' ? Date.now() : 0, lastSent = '';
  function sampleScroll() {
    const h = document.documentElement.scrollHeight - innerHeight;
    const p = h > 0 ? Math.round(Math.min(1, scrollY / h) * 100) : 100;
    if (p > maxScroll) maxScroll = p;
  }
  setInterval(() => { if (document.visibilityState === 'visible') { sampleScroll(); pxMilestones(); } }, 1000);
  function secondsSoFar() { return Math.round((shown + (since ? Date.now() - since : 0)) / 1000); }
  function sendLeave() {
    if (!db || legacy || !allowed()) return;
    sampleScroll();
    const secs = Math.min(86400, secondsSoFar()), key = secs + ':' + maxScroll;
    if (!secs || key === lastSent) return;
    lastSent = key;
    const row = rowFor('leave', document.title, { scroll: maxScroll, secs });
    // keepalive lets the request finish while the tab closes
    try {
      fetch(C.supabaseUrl + '/rest/v1/events', {
        method: 'POST', keepalive: true,
        headers: { apikey: C.supabaseAnonKey, Authorization: 'Bearer ' + C.supabaseAnonKey, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
        body: JSON.stringify(row)
      }).then(r => note('leave: ' + (r.ok ? 'saved' : 'error ' + r.status)), () => {});
    } catch (e) {}
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { if (since) { shown += Date.now() - since; since = 0; } sendLeave(); }
    else since = Date.now();
  });
  addEventListener('pagehide', sendLeave);

  async function sendLead(f) {
    if (!db) throw new Error('offline');
    const row = {
      name: f.name.trim().slice(0, 120), business: (f.business || '').trim().slice(0, 160),
      phone: (f.phone || '').trim().slice(0, 40), contact: (f.contact || '').trim().slice(0, 160),
      package: (f.package || '').slice(0, 60), message: (f.message || '').trim().slice(0, 2000),
      source: location.href.slice(0, 300), utm_source: utm.s || '', utm_campaign: utm.c || ''
    };
    const { error } = await db.from('leads').insert(row);
    if (error) throw error;
    track('lead', row.package || 'form');
  }

  // Clicks: elements with data-track="label" use that label; other links and buttons get one from their text
  document.addEventListener('click', e => {
    const t = e.target && e.target.closest ? e.target : null;
    if (!t) return;
    const el = t.closest('[data-track]');
    if (el) return track('click', el.dataset.track);
    const a = t.closest('a[href],button,[role="button"],summary');
    if (!a || a.closest('#br-privacy') || a.closest('[data-consent]')) return;
    const text = (a.getAttribute('aria-label') || a.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 50);
    let where = '';
    if (a.href) { try { const u = new URL(a.href, location.href); where = u.host === location.host ? sitePath(u.hostname, u.pathname) + u.hash : u.host + u.pathname; } catch (err) {} }
    track('click', (text || a.tagName.toLowerCase()) + (where ? ' → ' + where : ''));
  }, true);

  // ── Meta Pixel (Facebook). Loaded only after the visitor taps Accept, never on Decline. ──
  // It lets BRANTSY group visitors in Meta (by page, button, scroll, time, ad) for future ads.
  // Only page and button names are sent: no form fields, names, emails or phone numbers.
  const PX = C.metaPixel ? String(C.metaPixel).replace(/\D/g, '') : '';
  const siteName = /(^|\.)studio\.brantsy\.com$/.test(location.hostname) ? 'studio' : /brantsy\.com$/.test(location.hostname) ? 'hub' : location.hostname;
  let pxOn = false;
  const pxLang = () => { try { return (window.BR_I18N && window.BR_I18N.lang ? window.BR_I18N.lang() : localStorage.getItem('brantsy_lang')) === 'ka' ? 'ka' : 'en'; } catch (e) { return 'en'; } };
  const pxBase = () => ({ site: siteName, page: cut(location.pathname, 100), lang: pxLang(), source: utm.s || '', campaign: utm.c || '' });
  // Each event goes to Meta twice with the same id: from the browser (Pixel) and from BRANTSY's server
  // (Conversions API, C.capiUrl), so it still arrives when a blocker stops the Pixel. Meta counts it once.
  const ck = n => { const m = document.cookie.match(new RegExp('(?:^|; )' + n + '=([^;]*)')); return m ? decodeURIComponent(m[1]) : ''; };
  const fbclid = q.get('fbclid');
  function px(kind, name, data) {
    if (!pxOn || !window.fbq) return;
    const d = Object.assign(pxBase(), data || {});
    const eid = sid.slice(0, 12) + '.' + Date.now().toString(36) + '.' + Math.random().toString(36).slice(2, 8);
    try { window.fbq(kind, name, d, { eventID: eid }); note('pixel: ' + name); } catch (e) {}
    if (!C.capiUrl) return;
    const fbc = ck('_fbc') || (fbclid ? 'fb.1.' + Date.now() + '.' + cut(fbclid, 400) : '');
    const body = JSON.stringify({ consent: 'yes', event_name: name, event_id: eid, event_time: Math.floor(Date.now() / 1000), url: location.href, data: d, fbp: ck('_fbp'), fbc });
    try { fetch(C.capiUrl, { method: 'POST', keepalive: true, mode: 'cors', headers: { 'Content-Type': 'text/plain' }, body }).then(r => note('server copy: ' + name + ' ' + r.status), () => note('server copy: failed')); } catch (e) {}
  }
  function pixelStart() {
    if (pxOn || !PX || !allowed()) return;
    pxOn = true;
    /* Meta's standard loader */
    !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v;
      s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s); }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('set', 'autoConfig', false, PX); // no automatic form or button scraping
    window.fbq('consent', 'grant');
    window.fbq('init', PX);
    px('track', 'PageView');
    px('track', 'ViewContent', { content_type: 'page', content_name: cut(document.title, 100) });
  }
  function pixelStop() {
    if (window.fbq) try { window.fbq('consent', 'revoke'); } catch (e) {}
    pxOn = false;
    for (const d of ['', '; domain=brantsy.com', '; domain=.brantsy.com']) try { document.cookie = '_fbp=; path=/; max-age=0' + d; } catch (e) {}
  }
  const CONTACT = /telegram|t\.me|messenger|m\.me|facebook|whatsapp|wa\.me|instagram|mailto|tel:|viber|get your site|contact|order|საიტი|დამიკავშირდი|შეკვეთ/i;
  function pxEvent(type, label, extra) {
    if (!pxOn) return;
    const l = String(label || '');
    if (type === 'view' || type === 'leave') return;
    if (type === 'lead') return px('track', 'Lead', { content_name: cut(l, 100) });
    if (type !== 'click') return px('trackCustom', 'SiteAction', { action: cut(type, 40), label: cut(l, 100) });
    let m;
    if ((m = l.match(/^work:(.*)/))) return px('track', 'ViewContent', { content_type: 'showcase', content_name: cut(m[1], 100) });
    if ((m = l.match(/^package:(.*)/))) return px('trackCustom', 'ChoosePackage', { content_name: cut(m[1], 100) });
    if ((m = l.match(/^hub:(.*)/))) return px('track', 'ViewContent', { content_type: 'business', content_name: cut(m[1], 100) });
    if (CONTACT.test(l)) {
      const ch = (l.match(/telegram|messenger|facebook|whatsapp|instagram|mailto|tel/i) || ['site'])[0].toLowerCase();
      return px('track', 'Contact', { content_name: cut(l, 100), channel: ch });
    }
    px('trackCustom', 'ButtonClick', { label: cut(l, 100) });
  }
  // Scroll depth (25/50/75/100%) and time on page (15/30/60/120 s), each sent once per page
  const pxDone = {};
  function pxMilestones() {
    if (!pxOn) return;
    for (const p of [25, 50, 75, 100]) if (maxScroll >= p && !pxDone['s' + p]) { pxDone['s' + p] = 1; px('trackCustom', 'ScrollDepth', { percent: p }); }
    const s = secondsSoFar();
    for (const t of [15, 30, 60, 120]) if (s >= t && !pxDone['t' + t]) { pxDone['t' + t] = 1; px('trackCustom', 'TimeOnPage', { seconds: t }); }
  }

  // ── Cookie banner: Accept or Decline. Decline stops all counting on this browser. ──
  function setConsent(v) {
    consent = v; ls.set('br_consent', v); ckSet(v); allSet(v);
    if (v === 'yes') pixelStart(); else pixelStop();
    if (v === 'no') { seen = false; pending.length = 0; vDel(); try { sessionStorage.removeItem('br_sid'); sessionStorage.removeItem('br_utm'); } catch (e) {} }
    else { const q2 = pending.splice(0); for (const a of q2) track(a[0], a[1], a[2]); if (!seen) track('view', debug ? 'debug check' : document.title); }
    const el = document.getElementById('br-privacy'); if (el) el.remove();
    room();
    if (document.getElementById('br-choice')) choice();
    note('choice: ' + (v === 'yes' ? 'accepted' : 'declined'));
  }
  // Shown straight away on a first visit: a clear card with two equal buttons, No, thanks and Yes, together.
  // The site stays usable behind it; nothing is counted until Accept.
  function banner() {
    if (document.getElementById('br-privacy')) return;
    let ka = false; try { ka = (window.BR_I18N && window.BR_I18N.lang ? window.BR_I18N.lang() : localStorage.getItem('brantsy_lang')) === 'ka'; } catch (e) {}
    const T = ka ? {
      h: 'გავუმჯობესდეთ ერთად?', p: 'ერთი შეხებით დაეხმარებით პატარა თბილისურ სტუდიას, გაიგოს, რომელი გვერდი და რეკლამა მუშაობს. ვიზიტებს BRANTSY-ის სამივე საიტზე ქუქი-ფაილებით ვითვლით, სახელების გარეშე, და Meta-ს (Facebook) ვუზიარებთ ჩვენი რეკლამებისთვის. თქვენი თანხმობის გარეშე არაფერი ითვლება.',
      more: 'კონფიდენციალურობა', no: 'არა, მადლობა', yes: 'კი, ერთად', label: 'ქუქი-ფაილები და ვიზიტების სტატისტიკა'
    } : {
      h: 'Shall we get better together?', p: 'One tap helps a small Tbilisi studio see which pages and ads work. We use cookies to count visits on all three BRANTSY sites, with no names, and share them with Meta (Facebook) for our ads. Nothing is counted without your yes.',
      more: 'Privacy', no: 'No, thanks', yes: 'Yes, together', label: 'Cookies and visit stats'
    };
    if (!document.getElementById('br-privacy-css')) {
      const st = document.createElement('style');
      st.id = 'br-privacy-css';
      st.textContent = '#br-privacy{position:fixed;z-index:9999;left:max(12px,env(safe-area-inset-left));right:max(12px,env(safe-area-inset-right));bottom:max(12px,env(safe-area-inset-bottom));box-sizing:border-box;background:#111;color:#f6ecd6;border:2px solid #f6ecd6;border-radius:16px;box-shadow:5px 5px 0 #8fd0ff;padding:14px 16px 16px;font:14px/1.45 Archivo,system-ui,-apple-system,sans-serif;letter-spacing:0;text-transform:none;text-align:left;animation:brpin .35s ease-out both}' +
        '#br-privacy h2{margin:0 0 4px;font:400 24px/1.1 "Permanent Marker","Marker Felt",cursive;color:#f6ecd6;letter-spacing:.01em;transform:none;text-shadow:none;-webkit-text-stroke:0}' +
        '#br-privacy p{margin:0 0 12px;font-size:14px;max-width:none;opacity:1;color:#f6ecd6}#br-privacy a{color:#8fd0ff;font-weight:700}' +
        '#br-privacy .r{display:flex;flex-wrap:wrap;gap:10px}#br-privacy button{flex:1 1 140px;padding:4px 8px;min-height:46px;border-radius:12px;border:2px solid #f6ecd6;font:800 15px/1.15 Archivo,system-ui,-apple-system,sans-serif;letter-spacing:0;text-transform:none;cursor:pointer;color:#111;box-shadow:3px 3px 0 #000}#br-privacy button:active{transform:translate(2px,2px);box-shadow:1px 1px 0 #000}#br-privacy .z{font-style:normal}' +
        '#br-privacy button:focus-visible{outline:3px solid #8fd0ff;outline-offset:2px}#br-privacy [data-c=no]{background:#8fd0ff}#br-privacy [data-c=yes]{background:#f6ecd6}' +
        '@media (min-width:700px){#br-privacy{left:auto;width:420px;right:max(20px,env(safe-area-inset-right));bottom:max(20px,env(safe-area-inset-bottom))}}' +
        '@keyframes brpin{from{transform:translateY(24px);opacity:0}}@media (prefers-reduced-motion:reduce){#br-privacy{animation:none}}';
      document.head.appendChild(st);
    }
    const el = document.createElement('div');
    el.id = 'br-privacy';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-labelledby', 'br-privacy-h');
    el.setAttribute('aria-describedby', 'br-privacy-p');
    el.innerHTML = '<h2 id="br-privacy-h">' + T.h + '</h2><p id="br-privacy-p">' + T.p + ' <a href="/privacy.html">' + T.more + '</a></p>' +
      '<div class="r"><button type="button" data-c="no">' + T.no + '</button><button type="button" data-c="yes"><i class="z" aria-hidden="true">⚡</i> ' + T.yes + '</button></div>';
    el.querySelector('[data-c="yes"]').onclick = () => setConsent('yes');
    el.querySelector('[data-c="no"]').onclick = () => setConsent('no');
    document.body.appendChild(el);
    room();
  }
  // On phones the card spans the bottom of the screen: while it is open, leave that much room
  // under the page, so the last lines can scroll up clear of it and nothing stays hidden.
  function room() {
    const el = document.getElementById('br-privacy');
    document.body.style.paddingBottom = el && innerWidth < 700 ? (el.offsetHeight + 24) + 'px' : '';
  }
  addEventListener('resize', room);
  // Floating Telegram chat button (bottom right). Hidden while the cookie card is open.
  function chatBtn() {
    let ka = false; try { ka = (window.BR_I18N && window.BR_I18N.lang ? window.BR_I18N.lang() : localStorage.getItem('brantsy_lang')) === 'ka'; } catch (e) {}
    if (!document.getElementById('br-chat-css')) {
      const st = document.createElement('style');
      st.id = 'br-chat-css';
      st.textContent = '#br-chat{position:fixed;z-index:9998;right:max(14px,env(safe-area-inset-right));bottom:max(14px,env(safe-area-inset-bottom));display:inline-flex;align-items:center;gap:8px;height:54px;min-width:54px;padding:0 15px;box-sizing:border-box;justify-content:center;border-radius:999px;background:#8fd0ff;color:#111;border:2.5px solid #111;box-shadow:4px 4px 0 #111;text-decoration:none;font:800 15px/1 Archivo,system-ui,-apple-system,sans-serif;letter-spacing:0;text-transform:none;transition:transform .15s,box-shadow .15s}' +
        '#br-chat:hover,#br-chat:focus-visible{transform:translate(-2px,-2px);box-shadow:6px 6px 0 #111;outline:none}#br-chat:focus-visible{outline:3px solid #f6ecd6;outline-offset:3px}' +
        '#br-chat svg{width:24px;height:24px;flex:none}#br-chat span{white-space:nowrap}' +
        'body:has(> #br-privacy) #br-chat{display:none}' +
        '@media (min-width:700px){footer{padding-right:max(170px,calc(150px + env(safe-area-inset-right)))!important}}' +
        '@media (max-width:699px){#br-chat{padding:0;width:54px}#br-chat span{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}footer{padding-right:max(84px,calc(70px + env(safe-area-inset-right)))!important}}';
      document.head.appendChild(st);
    }
    let a = document.getElementById('br-chat');
    if (!a) {
      a = document.createElement('a');
      a.id = 'br-chat';
      a.href = C.telegram || 'https://t.me/Brantsy4';
      a.target = '_blank';
      a.rel = 'noopener';
      a.setAttribute('data-track', 'telegram:chat');
      document.body.appendChild(a);
    }
    a.setAttribute('aria-label', ka ? 'მომწერე Telegram-ზე' : 'Chat on Telegram');
    a.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21.5 3.6 2.9 10.8c-1.2.5-1.2 1.4-.2 1.7l4.7 1.5 1.8 5.6c.2.6.4.8.9.8.4 0 .6-.2.9-.5l2.3-2.2 4.8 3.5c.9.5 1.5.2 1.7-.8l3.1-14.7c.3-1.3-.5-1.9-1.4-1.5ZM8.4 13.6l9.6-6.1c.5-.3.9-.1.5.2l-8.1 7.4-.3 3.4-1.7-4.9Z" fill="#111"/></svg><span>' + (ka ? 'მომწერე' : 'Chat') + '</span>';
  }
  // The studio site shows no card over the page (BRANTSY's choice): the choice sits in the footer instead.
  // Without Accept nothing is counted; a choice made before, or on brantsy.com, still counts.
  function startBanner() { if (!document.getElementById('choice')) choice(); } // the privacy page has its own choice box
  function choice(open) {
    const ft = document.querySelector('footer') || document.body;
    let el = document.getElementById('br-choice');
    let ka = false; try { ka = (window.BR_I18N && window.BR_I18N.lang ? window.BR_I18N.lang() : localStorage.getItem('brantsy_lang')) === 'ka'; } catch (e) {}
    const T = ka ? {
      h: 'გავუმჯობესდეთ ერთად?', p: 'ერთი შეხებით დაეხმარები პატარა თბილისურ სტუდიას, გაიგოს, რომელი გვერდი და რეკლამა მუშაობს. ვიზიტებს BRANTSY-ის სამივე საიტზე ქუქი-ფაილებით ვითვლი, სახელების გარეშე, და Meta-ს (Facebook) ვუზიარებ ჩემი რეკლამებისთვის. შენი თანხმობის გარეშე არაფერი ითვლება.',
      no: 'არა, მადლობა', yes: 'კი, ერთად', on: 'შენი ვიზიტი ითვლება, მადლობა! ⚡', off: 'შენი ვიზიტი არ ითვლება.', ch: 'შეცვლა', more: 'კონფიდენციალურობა'
    } : {
      h: 'Shall we get better together?', p: 'One tap helps a small Tbilisi studio see which pages and ads work. I use cookies to count visits on all three BRANTSY sites, with no names, and share them with Meta (Facebook) for my ads. Nothing is counted without your yes.',
      no: 'No, thanks', yes: 'Yes, together', on: 'Your visit is counted, thank you! ⚡', off: 'Your visit is not counted.', ch: 'Change', more: 'Privacy'
    };
    if (!document.getElementById('br-choice-css')) {
      const st = document.createElement('style'); st.id = 'br-choice-css';
      st.textContent = '#br-choice{flex:1 1 100%;width:100%;margin-top:14px;padding-top:12px;border-top:1px solid currentColor;font:13px/1.5 Archivo,system-ui,-apple-system,sans-serif;letter-spacing:0;text-transform:none}' +
        '#br-choice p{margin:0 0 8px;max-width:60em}#br-choice a{color:inherit;font-weight:700}#br-choice .h{display:block;font-size:17px;margin-bottom:2px}#br-choice .r{display:flex;gap:10px;flex-wrap:wrap}' +
        '#br-choice button{min-height:44px;min-width:150px;padding:4px 14px;border-radius:12px;border:2px solid #111;background:#f6ecd6;color:#111;box-shadow:3px 3px 0 #111;font:800 15px/1.15 Archivo,system-ui,-apple-system,sans-serif;cursor:pointer}#br-choice [data-c=no]{background:#8fd0ff}#br-choice .r button:active{transform:translate(2px,2px);box-shadow:1px 1px 0 #111}#br-choice .z{font-style:normal}' +
        '#br-choice button:focus-visible{outline:3px solid #8fd0ff;outline-offset:2px}#br-choice .l{background:none;color:inherit;box-shadow:none;border:0;min-width:0;min-height:0;padding:0;text-decoration:underline;font-weight:700}';
      document.head.appendChild(st);
    }
    if (!el) { el = document.createElement('div'); el.id = 'br-choice'; el.setAttribute('aria-label', ka ? 'ვიზიტების დათვლა' : 'Visit counting'); ft.appendChild(el); }
    if ((consent === 'yes' || consent === 'no') && !open) {
      el.innerHTML = '<span>' + (consent === 'yes' ? T.on : T.off) + '</span> <button type="button" class="l" data-c="ch">' + T.ch + '</button> · <a href="/privacy.html">' + T.more + '</a>';
      el.querySelector('[data-c="ch"]').onclick = () => { choice(true); const b = el.querySelector('button'); if (b) b.focus(); };
    } else {
      el.innerHTML = '<b class="h">' + T.h + '</b><p>' + T.p + ' <a href="/privacy.html">' + T.more + '</a></p><div class="r"><button type="button" data-c="no">' + T.no + '</button><button type="button" data-c="yes"><i class="z" aria-hidden="true">⚡</i> ' + T.yes + '</button></div>';
      el.querySelector('[data-c="yes"]').onclick = () => setConsent('yes');
      el.querySelector('[data-c="no"]').onclick = () => setConsent('no');
    }
  }
  // Any element with data-consent (the footer "Cookie settings" link) opens the banner again
  document.addEventListener('click', e => {
    const t = e.target && e.target.closest && e.target.closest('[data-consent]');
    if (t) { e.preventDefault(); e.stopPropagation(); choice(true); }
  }, true);
  if (document.body) { startBanner(); chatBtn(); } else addEventListener('DOMContentLoaded', () => { startBanner(); chatBtn(); });

  // Redraw the cookie pill in the new language when the visitor flips EN / KA
  function relang() { const el = document.getElementById('br-privacy'); if (el) { el.remove(); banner(); } if (document.getElementById('br-choice')) choice(); chatBtn(); }
  window.BR = { ok: !!db, db, track, sendLead, cfg: C, consent: () => consent, setConsent, banner, relang };
  if (debug) note('choice so far: ' + (consent === 'yes' ? 'accepted' : consent === 'no' ? 'declined, nothing is sent' : 'not answered yet, nothing sent until OK'));
  if (allowed()) pixelStart();
  track('view', debug ? 'debug check' : document.title);
})();
