// Every lightning bolt on the page becomes a 3D BRANTSY bolt: it floats, a blue light glints
// across it, and it tilts with the mouse (on iPhone: drag the bolt beside the headline, or tap it
// and allow motion to tilt with the phone). js/bolt-engine.js draws them in the background, only while
// they're on screen. Where 3D can't run, the flat bolts stay. Add ?b3d to the address for a status line.
(() => {
  const flat = [...document.querySelectorAll('svg.bolt')];
  if (!flat.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const ENGINE = '/js/bolt-engine.js?v=1', W = 200, H = 300;
  const say = m => { if (!/[?&]b3d/.test(location.search)) return; const d = document.createElement('p'); d.textContent = m; d.setAttribute('role', 'status'); d.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:99;background:#111;color:#fff;padding:6px 10px;font:14px monospace'; document.body.appendChild(d) };
  const canvas = it => { const c = document.createElement('canvas'); c.width = W; c.height = H; c.setAttribute('aria-hidden', 'true'); c.setAttribute('class', it.svg.getAttribute('class') + ' b3'); return c };
  const items = flat.map((svg, i) => {
    const f = [...svg.querySelectorAll('path')].map(p => (p.getAttribute('fill') || '').toLowerCase());
    return { i, svg, ph: i * 1.7, sec: svg.closest('[data-s]'), seen: false, kind: f.length > 1 ? 'cream' : f[0] === '#111' ? 'black' : f[0] === '#8fd0ff' ? 'blue' : 'cream' };
  });

  // The flat bolt gives its place to a canvas (same classes, so same spot and scroll motion) once its first picture is ready
  const io = new IntersectionObserver(es => { for (const e of es) { const it = items.find(i => i.c === e.target || i.svg === e.target); if (it) it.seen = e.isIntersecting } go() }, { rootMargin: '80px' });
  const put = (it, paint) => {
    if (!it.c) {
      it.c = canvas(it); paint(it);
      it.svg.after(it.c); io.unobserve(it.svg); it.svg.style.display = 'none'; io.observe(it.c);
      if (window.BRmotion) BRmotion();
      if (it === lead) grab();
    } else paint(it);
  };

  // tilt: mouse everywhere; on touch screens drag the hero bolt, or tap it to use the phone's motion
  let tx = 0, ty = 0, rx = 0, ry = 0;
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { tx = (e.clientY / innerHeight - .5) * .9; ty = (e.clientX / innerWidth - .5) * 1.3 } }, { passive: true });
  const lead = items.find(it => it.svg.matches('#hero .bolt.a'));
  const tilt = e => { if (e.gamma == null) return; ty = Math.max(-1, Math.min(1, e.gamma / 30)); tx = Math.max(-.8, Math.min(.8, (e.beta - 45) / 40)) };
  const DOE = window.DeviceOrientationEvent, ask = DOE && typeof DOE.requestPermission === 'function';
  if (DOE && !ask && matchMedia('(pointer: coarse)').matches) addEventListener('deviceorientation', tilt);
  function grab() {
    let sx = 0, sy = 0; const c = lead.c;
    c.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY });
    c.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' && e.buttons) { ty = (e.clientX - sx) / 60; tx = (e.clientY - sy) / 80 } }, { passive: true });
    if (ask) c.addEventListener('click', () => DOE.requestPermission().then(r => { if (r === 'granted') addEventListener('deviceorientation', tilt) }).catch(() => {}), { once: true });
  }

  const gap = matchMedia('(hover:none),(max-width:899px)').matches ? 32 : 15, t0 = performance.now();
  let raf = 0, last = 0, busy = false, send = null, sizeSent = false;
  const go = () => { if (send && !raf && !busy && !document.hidden && items.some(i => i.seen)) raf = requestAnimationFrame(loop) };
  document.addEventListener('visibilitychange', go);
  function loop(now) {
    raf = 0;
    if (document.hidden) return;
    if (now - last < gap) { raf = requestAnimationFrame(loop); return }
    last = now;
    const t = (now - t0) / 1000; rx += (tx - rx) * .08; ry += (ty - ry) * .08;
    const jobs = [];
    for (const it of items) {
      if (!it.seen && it.c) continue; // off screen: rests, once it has its first picture
      const q = t + it.ph, p = it.sec && it.sec.__p || 0;
      jobs.push({ i: it.i, kind: it.kind, r: [rx + Math.sin(q * .9) * .08, ry + Math.sin(q * .6) * .25 + p * 2.4, Math.sin(q * .7) * .05], y: Math.sin(q * 1.3) * 2.5, g: [-40 + Math.sin(q * .8) * 70, 20 + Math.cos(q * .6) * 30] });
    }
    if (jobs.length) { busy = true; send(jobs) }
  }

  // Background drawing: the page only swaps in finished pictures
  function background() {
    if (typeof OffscreenCanvas === 'undefined' || !('ImageBitmapRenderingContext' in window)) return onPage('no background 3D');
    let w; try { w = new Worker(ENGINE, { type: 'module' }) } catch (e) { return onPage(e.message) }
    let done = false; const fail = m => { if (done) return; done = true; w.terminate(); onPage(m) };
    let alive = false; setTimeout(() => { if (!alive && !document.hidden && busy) fail('no answer') }, 10000);
    w.onerror = e => { e.preventDefault && e.preventDefault(); fail('worker error') };
    w.onmessage = e => {
      if (done) return;
      if (e.data.fail) return fail(e.data.fail);
      for (const [i, bmp] of e.data.out) put(items[i], it => { (it.b = it.b || it.c.getContext('bitmaprenderer')).transferFromImageBitmap(bmp) });
      alive = true; busy = false; go();
    };
    send = jobs => { w.postMessage(sizeSent ? { jobs } : { size: [W, H], jobs }); sizeSent = true };
    say('3D on: ' + items.length + ' bolts'); go();
  }
  // Older browsers: draw on the page itself, as before
  async function onPage(why) {
    send = null; busy = false;
    try {
      const m = await import(ENGINE), draw = m.engine(document.createElement('canvas'), W, H);
      items.forEach(it => { if (it.c) { const c = canvas(it); it.c.replaceWith(c); io.unobserve(it.c); it.c = c; it.b = null; io.observe(c); if (it === lead) grab() } });
      send = jobs => { for (const j of jobs) { const src = draw(j); put(items[j.i], it => { const x = it.x = it.x || it.c.getContext('2d'); x.clearRect(0, 0, W, H); x.drawImage(src, 0, 0) }) } busy = false; go() };
      say('3D on (page, ' + why + ')'); go();
    } catch (err) { say('3D off: ' + (err && err.message || err)) }
  }

  items.forEach(it => io.observe(it.svg));
  // Start after the page itself is ready, so 3D never delays it
  const start = () => (window.requestIdleCallback || (f => setTimeout(f, 200)))(background, { timeout: 1500 });
  if (document.readyState === 'complete') start(); else addEventListener('load', start);
})();
