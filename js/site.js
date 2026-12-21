// Shared site helpers: Supabase client, visit tracking, lead sending.
// Works without Supabase too: then nothing is tracked and BR.ok is false.
(function () {
  const C = window.BRANTSY_CONFIG || {};
  const ok = !!(C.supabaseUrl && C.supabaseAnonKey && window.supabase);
  let db = null;
  try { if (ok) db = window.supabase.createClient(C.supabaseUrl, C.supabaseAnonKey, { auth: { persistSession: false } }); } catch (e) { db = null; }

  const ss = {
    get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }
  };

  // Where the visitor came from (Facebook ads add utm_* or fbclid to the link)
  const q = new URLSearchParams(location.search);
  let utm = {};
  try { utm = JSON.parse(ss.get('br_utm') || '{}') || {}; } catch (e) { utm = {}; }
  if (q.get('utm_source') || q.get('utm_campaign') || q.get('fbclid')) {
    utm = {
      s: (q.get('utm_source') || (q.get('fbclid') ? 'facebook' : '')).slice(0, 100),
      c: (q.get('utm_campaign') || '').slice(0, 100)
    };
    ss.set('br_utm', JSON.stringify(utm));
  }

  let sid = ss.get('br_sid');
  if (!sid) { sid = Math.random().toString(36).slice(2, 12); ss.set('br_sid', sid); }
  const device = matchMedia('(max-width: 760px)').matches ? 'mobile' : 'desktop';
  const ref = (document.referrer || '').slice(0, 300);

  function track(type, label) {
    if (!db) return;
    db.from('events').insert({
      session: sid, type, page: location.pathname.slice(0, 200), label: String(label || '').slice(0, 120),
      referrer: ref, utm_source: utm.s || '', utm_campaign: utm.c || '', device
    }).then(() => {}, () => {});
  }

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

  // Any element with data-track="label" is counted when clicked
  document.addEventListener('click', e => {
    const el = e.target.closest && e.target.closest('[data-track]');
    if (el) track('click', el.dataset.track);
  }, true);

  window.BR = { ok: !!db, db, track, sendLead, cfg: C };
  track('view', document.title);
})();
