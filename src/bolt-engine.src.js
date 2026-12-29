// The 3D drawing part of the lightning bolts. Normally runs in a background worker, so drawing never
// holds up scrolling. If a browser can't do 3D in a worker, js/bolts.js runs the same file on the page.
// Built file: js/bolt-engine.js
//   npx esbuild src/bolt-engine.src.js --bundle --minify --format=esm --outfile=js/bolt-engine.js   (three@0.160.0)
import { WebGLRenderer, SRGBColorSpace, Scene, PerspectiveCamera, Shape, ExtrudeGeometry, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, BackSide, Group, Mesh, AmbientLight, DirectionalLight, PointLight } from 'three';

export function engine(canvas, W, H) {
  const R = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  R.setPixelRatio(1); R.setSize(W, H, false); R.outputColorSpace = SRGBColorSpace;
  const S = new Scene(), C = new PerspectiveCamera(30, W / H, 1, 600); C.position.set(0, 0, 235);
  const P = [[38, 2], [6, 56], [26, 56], [16, 98], [54, 38], [33, 38]], sh = new Shape();
  P.forEach(([x, y], i) => i ? sh.lineTo(x - 30, 50 - y) : sh.moveTo(x - 30, 50 - y)); sh.closePath();
  const G = new ExtrudeGeometry(sh, { depth: 9, bevelEnabled: true, bevelThickness: 2.2, bevelSize: 1.6, bevelSegments: 3 }); G.center();
  const ink = new MeshBasicMaterial({ color: 0x111111, side: BackSide });
  const make = (body, outline, echo) => {
    const g = new Group(); g.add(new Mesh(G, body));
    if (outline) { const o = new Mesh(G, ink); o.scale.setScalar(1.07); g.add(o) }
    if (echo) { const e = new Mesh(G, new MeshStandardMaterial({ color: 0x8fd0ff, roughness: .5 })); e.position.set(4, -5, -9); g.add(e) }
    g.visible = false; S.add(g); return g;
  };
  const look = {
    cream: make(new MeshPhysicalMaterial({ color: 0xf6ecd6, roughness: .32, clearcoat: 1, clearcoatRoughness: .15, sheen: .4, sheenColor: 0x8fd0ff }), true, true),
    black: make(new MeshPhysicalMaterial({ color: 0x151515, roughness: .28, metalness: .2, clearcoat: 1, clearcoatRoughness: .1 }), false, false),
    blue: make(new MeshPhysicalMaterial({ color: 0x8fd0ff, roughness: .3, clearcoat: 1, clearcoatRoughness: .15 }), true, false)
  };
  S.add(new AmbientLight(0xffffff, .75));
  const key = new DirectionalLight(0xffffff, 2.2); key.position.set(40, 60, 90); S.add(key);
  const glint = new PointLight(0x8fd0ff, 900, 0, 1.6); S.add(glint);
  // j: { kind, r: [x, y, z rotation], y: float height, g: [glint x, y] }
  return j => {
    for (const k in look) look[k].visible = k === j.kind;
    const g = look[j.kind]; g.rotation.set(j.r[0], j.r[1], j.r[2]); g.position.y = j.y;
    glint.position.set(j.g[0], j.g[1], 60);
    R.render(S, C);
    return canvas;
  };
}

if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  let cv, draw;
  self.onmessage = e => {
    try {
      const m = e.data;
      if (m.size) { cv = new OffscreenCanvas(m.size[0], m.size[1]); cv.addEventListener('webglcontextlost', () => self.postMessage({ fail: 'context lost' })); draw = engine(cv, m.size[0], m.size[1]) }
      const out = m.jobs.map(j => { draw(j); return [j.i, cv.transferToImageBitmap()] });
      self.postMessage({ out }, out.map(o => o[1]));
    } catch (err) { self.postMessage({ fail: String(err && err.message || err) }) }
  };
}
