/* ================= 3D ship view =================
   A live 3D view of the ship you're in: shield faces light up and ripple where they take hits, the
   hull scorches as overall health falls, and the parts of the ship tied to each system light up when
   the game flags that system (thrusters, weapons, shields, coolers, quantum drive, radar, power).

   What the telemetry gives: overall shield level, 1/2/4 shield faces, ONE overall hull health number and
   the warning panel (annunciator) states. There is no per-part hull damage, so the scorching shows overall
   health, not where you were hit. A hit's side is worked out from which shield face dropped.

   The ships are original stand-in models built here from a few shapes per ship type. Star Citizen's own
   ship models and artwork can't be used (Star Citizen Developer Terms, section 3).
   Plain WebGL 1, no libraries. Display only: nothing here sends anything to the game. */

/* ---------- geometry ---------- */
// Parts: which system a piece of the ship belongs to. Order matters (shader uniform index).
const S3_PARTS = ["hull", "pwr", "wpn", "thr", "shld", "cool", "qdrv", "radr"];
const S3P = Object.fromEntries(S3_PARTS.map((p, i) => [p, i]));

function s3Mesh(){
  const pos = [], nor = [], part = [];
  let tone = 0;  // paint: 0 light, 1 dark, 2 stripe, 3 glass (stored as part + 10 * tone)
  // Guns and cooler vents default to the dark paint, so every ship gets some two-tone without extra work.
  const autoTone = p => tone === 0 && (p === S3P.wpn || p === S3P.cool) ? 1 : tone;
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const tri = (a, b, c, p) => {
    const n = norm(cross(sub(b, a), sub(c, a)));
    if(!isFinite(n[0]) || (n[0] === 0 && n[1] === 0 && n[2] === 0)) return;
    for(const v of [a, b, c]){ pos.push(v[0], v[1], v[2]); nor.push(n[0], n[1], n[2]); part.push(p + 10 * autoTone(p)); }
  };
  // Triangle with its own normal per corner (smooth shading). Winding follows the normals.
  const triN = (a, b, c, na, nb, nc, p) => {
    const g = cross(sub(b, a), sub(c, a));
    if(g[0] === 0 && g[1] === 0 && g[2] === 0) return;
    if(g[0] * (na[0] + nb[0] + nc[0]) + g[1] * (na[1] + nb[1] + nc[1]) + g[2] * (na[2] + nb[2] + nc[2]) < 0){ [b, c] = [c, b]; [nb, nc] = [nc, nb]; }
    for(const [v, n] of [[a, na], [b, nb], [c, nc]]){ pos.push(v[0], v[1], v[2]); nor.push(n[0], n[1], n[2]); part.push(p + 10 * autoTone(p)); }
  };
  // Smooth surface from a grid of points G[i][j] (i along the length, j around; closed around if wrap).
  // Normals come from the grid's neighbours and point away from ctr(i) (the local axis).
  const grid = (G, p, wrap, ctr) => {
    const I = G.length, J = G[0].length, N = [];
    for(let i = 0; i < I; i++){ N.push([]);
      for(let j = 0; j < J; j++){
        const jp = wrap ? (j + 1) % J : Math.min(j + 1, J - 1), jm = wrap ? (j - 1 + J) % J : Math.max(j - 1, 0);
        const ip = Math.min(i + 1, I - 1), im = Math.max(i - 1, 0);
        let n = cross(sub(G[ip][j], G[im][j]), sub(G[i][jp], G[i][jm]));
        if(Math.hypot(...n) < 1e-9){ const i2 = i < I / 2 ? Math.min(i + 1, I - 1) : Math.max(i - 1, 0);
          n = cross(sub(G[Math.min(i2 + 1, I - 1)][j], G[Math.max(i2 - 1, 0)][j]), sub(G[i2][jp], G[i2][jm])); }
        n = norm(n); const o = sub(G[i][j], ctr(i));
        if(n[0] * o[0] + n[1] * o[1] + n[2] * o[2] < 0) n = [-n[0], -n[1], -n[2]];
        N[i].push(n);
      }
    }
    for(let i = 0; i < I - 1; i++) for(let j = 0; j < (wrap ? J : J - 1); j++){
      const j2 = (j + 1) % J;
      triN(G[i][j], G[i][j2], G[i + 1][j2], N[i][j], N[i][j2], N[i + 1][j2], p);
      triN(G[i][j], G[i + 1][j2], G[i + 1][j], N[i][j], N[i + 1][j2], N[i + 1][j], p);
    }
  };
  // Catmull-Rom through section rows (each a list of numbers), seg steps per span.
  const spline = (secs, seg) => {
    const out = [], n = secs.length;
    for(let i = 0; i < n - 1; i++){
      const p0 = secs[Math.max(i - 1, 0)], p1 = secs[i], p2 = secs[i + 1], p3 = secs[Math.min(i + 2, n - 1)];
      for(let s = 0; s < seg; s++){ const t = s / seg, t2 = t * t, t3 = t2 * t;
        out.push(p1.map((_, k) => .5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3))); }
    }
    out.push(secs[n - 1].slice()); return out;
  };
  // Superellipse cross-section, 0 = right, counter-clockwise; e 2 = ellipse, higher = boxier, under 2 = diamond-like.
  // tw: top width factor (top half narrower or wider than the bottom).
  const RING = 24;
  const ring = (cx, cy, z, w, h, e, tw = 1) => { const r = [];
    for(let j = 0; j < RING; j++){ const t = j / RING * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
      const x = Math.sign(c) * Math.abs(c) ** (2 / e), y = Math.sign(s) * Math.abs(s) ** (2 / e);
      r.push([cx + x * w * (s > 0 ? 1 + (tw - 1) * s : 1), cy + y * h, z]); }
    return r; };
  const kToE = k => k < .42 ? 1.15 + k / .42 * .85 : 2 + (k - .42) / .58 * 5;
  const cap = (r, n, p) => { const c = r.reduce((s, v) => [s[0] + v[0] / r.length, s[1] + v[1] / r.length, s[2] + v[2] / r.length], [0, 0, 0]);
    for(let j = 0; j < r.length; j++) triN(c, r[j], r[(j + 1) % r.length], n, n, n, p); };
  const quad = (a, b, c, d, p) => { tri(a, b, c, p); tri(a, c, d, p); };
  // Outward winding is fixed afterwards by checking against the piece's centre, so callers needn't care.
  const M = {
    pos, nor, part,
    // Paint for what's built next: "light", "dark", "stripe" or "glass". Returns M so calls can chain.
    paint(t){ tone = {light: 0, dark: 1, stripe: 2, glass: 3}[t] ?? 0; return M; },
    // Run fn with a paint, then go back to the previous one.
    with(t, fn){ const old = tone; M.paint(t); fn(); tone = old; },
    // Hexahedron from 8 corners: bottom 0-3, top 4-7, both counter-clockwise seen from above.
    hex(c, p){
      const ctr = c.reduce((s, v) => [s[0] + v[0] / 8, s[1] + v[1] / 8, s[2] + v[2] / 8], [0, 0, 0]);
      const faces = [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]];
      for(const f of faces) M.face(f.map(i => c[i]), ctr, p);
    },
    // Faceted slab: a convex outline [[x, z], ...] seen from above, from height y0 to y1. Both caps are shrunk
    // towards the middle by bev (0..1 of the way) on the outside, which gives the edges a chamfer.
    prism(pts, y0, y1, p, bev = .06){
      const cx = pts.reduce((s, q) => s + q[0], 0) / pts.length, cz = pts.reduce((s, q) => s + q[1], 0) / pts.length;
      const ym = (y0 + y1) / 2, sh = (q, k) => [cx + (q[0] - cx) * (1 - k), cz + (q[1] - cz) * (1 - k)];
      const rings = [[y0, bev], [y0 + (y1 - y0) * .2, 0], [y1 - (y1 - y0) * .2, 0], [y1, bev]].map(([y, k]) => pts.map(q => { const r = sh(q, k); return [r[0], y, r[1]]; }));
      const ctr = [cx, ym, cz];
      M.face(rings[0], ctr, p); M.face(rings[3], ctr, p);
      for(let r = 0; r < 3; r++) for(let i = 0; i < pts.length; i++){ const j = (i + 1) % pts.length;
        M.face([rings[r][i], rings[r][j], rings[r + 1][j], rings[r + 1][i]], ctr, p); }
    },
    face(vs, ctr, p){
      const n = cross(sub(vs[1], vs[0]), sub(vs[2], vs[0]));
      const out = sub(vs[0], ctr);
      if(n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) vs = vs.slice().reverse();
      for(let i = 1; i < vs.length - 1; i++) tri(vs[0], vs[i], vs[i + 1], p);
    },
    // Box from centre and half sizes with softened edges; tw: top width, fw/fh: front width/height factors.
    box(x, y, z, w, h, l, p, o = {}){
      const tw = o.tw ?? 1, fw = o.fw ?? 1, fh = o.fh ?? 1, bv = Math.min(w, h, l) * .22;
      const at = u => [1 + (fw - 1) * u, 1 + (fh - 1) * u];  // u 0 back, 1 front
      const sec = (zz, u, shrink) => { const [a, c] = at(u); const ww = w * a - shrink, hh = h * c - shrink;
        return ring(x, y, zz, Math.max(ww, 1e-4), Math.max(hh, 1e-4), 7, tw); };
      const G = [sec(z - l, 0, bv), sec(z - l + bv, bv / (2 * l), 0), sec(z + l - bv, 1 - bv / (2 * l), 0), sec(z + l, 1, bv)];
      grid(G, p, true, () => [x, y, z]);
      cap(G[3], [0, 0, 1], o.capF ?? p); cap(G[0], [0, 0, -1], o.capB ?? p);
    },
    // Lofted body along z: sections [z, halfWidth, halfHeight, yOffset], smoothed between sections.
    // k: corner fill (.42 round, higher boxier, lower diamond); x: sideways offset; seg: smoothing steps.
    loft(secs, p, o = {}){
      const e = o.e ?? kToE(o.k ?? .42), ox = o.x ?? 0;
      const S = spline(secs, o.seg ?? 6).map(s => [s[0], Math.max(s[1], 0), Math.max(s[2], 0), s[3]]);
      const G = S.map(([z, w, h, y]) => ring(ox, y, z, Math.max(w, 1e-4), Math.max(h, 1e-4), e, o.tw ?? 1));
      grid(G, p, true, i => [ox, S[i][3], S[i][0]]);
      const f = S[S.length - 1], b = S[0];
      if(f[1] > .001) cap(G[G.length - 1], [0, 0, 1], o.capF ?? p);
      if(b[1] > .001) cap(G[0], [0, 0, -1], o.capB ?? p);
    },
    // Cylinder along z (engines, gun barrels, pods), l = half length, r at the back, r2 at the front.
    // Thruster parts get a recessed nozzle at the back.
    // axis: "y" stands it upright (turret rings, domes), with the "front" end on top.
    // axis: "x" lays it sideways (wheels, axles), with the "front" end to the right.
    cyl(x, y, z, r, l, p, o = {}){
      const n = Math.max(o.n ?? 20, 12), r2 = o.r2 ?? r, up = o.axis === "y" || o.axis === "x", sx = o.axis === "x";
      const T = v => sx ? [x + (v[2] - z), v[1], z - (v[0] - x)] : up ? [v[0], y + (v[2] - z), z - (v[1] - y)] : v;
      const TN = v => sx ? [v[2], v[1], -v[0]] : up ? [v[0], v[2], -v[1]] : v;
      const ring2 = (rr, zz) => { const a = [];
        for(let i = 0; i < n; i++){ const t = i / n * Math.PI * 2; a.push(T([x + Math.cos(t) * rr, y + Math.sin(t) * rr, zz])); } return a; };
      const bv = Math.min(r, r2, l) * .18;  // small rounded lip at each end
      const G = [ring2(r * .86, z - l), ring2(r, z - l + bv), ring2(r2, z + l - bv), ring2(r2 * .86, z + l)];
      grid(G, p, true, () => [x, y, z]);
      cap(G[3], TN([0, 0, 1]), o.capF ?? p);
      if(p === S3P.thr && !o.capB && !up){  // nozzle: a short inner wall and a glowing back plate set in
        const d = Math.min(l * .5, r * .6), inner = [ring2(r * .86, z - l), ring2(r * .7, z - l + d * .3), ring2(r * .66, z - l + d)];
        grid(inner, p, true, i => [x, y, z - l + 5]);
        cap(inner[2], [0, 0, -1], p);
      } else cap(G[0], TN([0, 0, -1]), o.capB ?? p);
    },
    // Flat wing, right side; root edge at x0 from z0 (back) to z1 (front), tip at x1 from tz0 to tz1.
    wing(x0, z0, z1, x1, tz0, tz1, y, ty, th, p){
      const t2 = th * .35;
      M.hex([[x0, y - th, z0], [x1, ty - t2, tz0], [x1, ty - t2, tz1], [x0, y - th, z1],
             [x0, y + th, z0], [x1, ty + t2, tz0], [x1, ty + t2, tz1], [x0, y + th, z1]], p);
    },
    // Slab from a 4-point outline [root front?, tip, tip, root] with thickness t along axis "y" (default)
    // or "x". It's thickest along the middle of the p0-p3 / p1-p2 chords and rounds off at the edges.
    plate(pts, t, p, axis = "y", edge = .3){
      const k = axis === "x" ? 0 : 1, C = 9, R = 4, lerp = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u);
      const prof = u => edge + (1 - edge) * Math.sin(Math.PI * u) ** .35;  // thickness across the chord
      const top = [], bot = [];
      for(let i = 0; i <= R; i++){ const v = i / R, a = lerp(pts[0], pts[1], v), b = lerp(pts[3], pts[2], v);
        const rt = [], rb = [];
        for(let c = 0; c <= C; c++){ const u = c / C, q = lerp(a, b, u), d = t * prof(u);
          const qt = q.slice(), qb = q.slice(); qt[k] += d; qb[k] -= d; rt.push(qt); rb.push(qb); }
        top.push(rt); bot.push(rb); }
      // Around the section: top row then bottom row backwards, so each span is a closed loop.
      const G = top.map((rt, i) => [...rt, ...bot[i].slice().reverse()]);
      const ctr = pts.reduce((s, v) => [s[0] + v[0] / 4, s[1] + v[1] / 4, s[2] + v[2] / 4], [0, 0, 0]);
      const axisC = i => { const v = i / R; return lerp(lerp(pts[0], pts[1], v), lerp(pts[3], pts[2], v), .5); };
      grid(G, p, true, axisC);
      const nr = norm(sub(axisC(0), ctr)), nt = norm(sub(axisC(R), ctr));
      cap(G[0], nr, p); cap(G[R], nt, p);
    },
    // Bar from a to b (points in x/z at height y), width w, half height h.
    bar(a, b, w, h, p){
      const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1, nx = -dz / l * w / 2, nz = dx / l * w / 2;
      M.plate([[a[0] - nx, a[1], a[2] - nz], [b[0] - nx, b[1], b[2] - nz], [b[0] + nx, b[1], b[2] + nz], [a[0] + nx, a[1], a[2] + nz]], h, p, "y", .7);
    },
    // Run fn for the right side, then again mirrored to the left.
    mirror(fn){
      const start = pos.length;
      fn();
      const end = pos.length;
      for(let i = start; i < end; i += 9){  // per triangle, mirror x and swap winding
        const v = [0, 1, 2].map(k => [-pos[i + k * 3], pos[i + k * 3 + 1], pos[i + k * 3 + 2]]);
        const nn = [0, 1, 2].map(k => [-nor[i + k * 3], nor[i + k * 3 + 1], nor[i + k * 3 + 2]]);
        const p = part[i / 3];
        for(const k of [0, 2, 1]){ pos.push(...v[k]); nor.push(...nn[k]); part.push(p); }
      }
    }
  };
  return M;
}

// Ship types. Each builds a stand-in model, nose towards +z.
const S3_TYPES = {
  fighter: {label: "Light fighter", build(M){
    M.loft([[-1.05, .14, .1, 0], [-.7, .2, .15, 0], [-.1, .19, .17, .02], [.45, .13, .13, .02], [.95, .03, .04, 0]], S3P.hull);
    M.box(0, .16, .25, .08, .06, .22, S3P.radr, {tw: .55, fw: .5, fh: .6});  // canopy
    M.loft([[.82, .05, .05, 0], [1.02, .0, .0, 0]], S3P.radr);              // nose sensor
    M.mirror(() => {
      M.wing(.16, -.75, .05, .95, -.7, -.42, 0, .04, .03, S3P.hull);
      M.cyl(.9, .02, -.35, .03, .32, S3P.wpn, {n: 6});                    // wingtip guns
      M.cyl(.18, .0, -.98, .11, .17, S3P.thr, {r2: .09});                // engines
      M.box(.32, .05, -.55, .07, .03, .12, S3P.cool);
      M.wing(.12, -.95, -.7, .2, -.95, -.84, .12, .48, .02, S3P.shld);   // tail fins
    });
    M.box(0, -.12, -.35, .1, .04, .2, S3P.pwr);
    M.box(0, .08, -.6, .07, .05, .14, S3P.qdrv);
  }},
  heavy: {label: "Heavy fighter / gunship", build(M){
    M.loft([[-1, .26, .17, 0], [-.55, .3, .22, 0], [.1, .27, .22, .02], [.55, .18, .16, .02], [.95, .06, .06, 0]], S3P.hull);
    M.box(0, .23, .35, .12, .07, .25, S3P.radr, {tw: .6, fw: .55, fh: .6});
    M.loft([[.85, .07, .06, 0], [1.03, .0, .0, 0]], S3P.radr);
    M.mirror(() => {
      M.wing(.25, -.7, .15, .85, -.55, -.25, -.02, .0, .045, S3P.hull);
      M.cyl(.82, .0, -.1, .05, .35, S3P.wpn, {n: 6});
      M.cyl(.45, .0, .15, .04, .3, S3P.wpn, {n: 6});
      M.cyl(.36, .02, -.85, .15, .25, S3P.thr, {r2: .12});
      M.box(.36, .02, -.45, .12, .1, .2, S3P.cool);
      M.box(.24, .18, -.5, .05, .05, .2, S3P.shld);
    });
    M.box(0, -.18, -.25, .14, .05, .3, S3P.pwr);
    M.box(0, .16, -.65, .1, .06, .18, S3P.qdrv);
  }},
  hauler: {label: "Freighter / multi-crew", build(M){
    M.loft([[-.95, .3, .26, .02], [-.4, .36, .3, .02], [.35, .34, .28, .02], [.7, .22, .2, .04], [.98, .08, .08, .04]], S3P.hull, {k: .3});
    M.box(0, .3, .62, .17, .07, .2, S3P.radr, {tw: .6, fw: .6, fh: .5});
    M.mirror(() => {
      M.box(.46, -.05, -.1, .1, .16, .45, S3P.hull, {fw: .8});                   // cargo pods
      M.wing(.34, -.45, .0, .78, -.35, -.1, .0, .02, .035, S3P.hull);
      M.cyl(.74, .02, -.2, .035, .25, S3P.wpn, {n: 6});
      M.cyl(.5, .14, -.85, .12, .17, S3P.thr, {r2: .1});
      M.cyl(.5, -.16, -.85, .12, .17, S3P.thr, {r2: .1});
      M.box(.2, .3, -.3, .08, .04, .16, S3P.cool);
      M.box(.3, .26, .2, .05, .04, .1, S3P.shld);
    });
    M.cyl(0, .35, .1, .05, .1, S3P.wpn, {n: 6});
    M.box(0, -.3, -.1, .16, .04, .3, S3P.pwr);
    M.box(0, .3, -.65, .12, .06, .2, S3P.qdrv);
  }},
  capital: {label: "Large ship", build(M){
    M.loft([[-1, .22, .2, 0], [-.6, .3, .26, 0], [.2, .27, .25, .02], [.7, .17, .17, .02], [1, .04, .05, 0]], S3P.hull, {k: .3});
    M.box(0, .27, .55, .12, .06, .2, S3P.radr, {tw: .6, fw: .55, fh: .5});
    M.box(0, .3, -.05, .07, .1, .25, S3P.hull, {tw: .7});                     // spine tower
    M.mirror(() => {
      M.box(.36, -.02, -.45, .1, .14, .45, S3P.hull, {fw: .7});                  // side hulls
      M.wing(.25, -.2, .3, .55, -.05, .2, .0, .0, .03, S3P.hull);
      for(const z of [-.2, .1, .4]) M.cyl(.3, .2, z, .03, .08, S3P.wpn, {n: 6});
      for(const [x, y] of [[.36, .08], [.36, -.12], [.16, .02]]) M.cyl(x, y, -1, .08, .12, S3P.thr, {r2: .065});
      M.box(.5, .1, -.6, .05, .04, .2, S3P.cool);
      M.box(.16, .3, .3, .05, .03, .1, S3P.shld);
    });
    M.box(0, -.26, -.2, .14, .05, .35, S3P.pwr);
    M.box(0, .42, -.15, .05, .04, .1, S3P.radr);
    M.box(0, .18, -.75, .12, .07, .15, S3P.qdrv);
  }},
  industrial: {label: "Mining / salvage", build(M){
    M.loft([[-.9, .3, .26, .03], [-.3, .4, .32, .03], [.3, .36, .3, .03], [.62, .22, .2, .05], [.78, .1, .1, .05]], S3P.hull, {k: .25});
    M.box(0, .32, .45, .15, .08, .18, S3P.radr, {tw: .6, fw: .6, fh: .6});
    M.box(0, -.1, .85, .07, .07, .2, S3P.wpn);                                  // tool arm
    M.cyl(0, -.1, 1.08, .09, .05, S3P.wpn, {n: 8, r2: .05});
    M.mirror(() => {
      M.cyl(.48, .18, -.4, .13, .3, S3P.thr, {r2: .11});
      M.cyl(.48, -.16, -.4, .13, .3, S3P.thr, {r2: .11});
      M.box(.42, .0, .2, .05, .12, .14, S3P.cool);
      M.box(.22, .33, -.1, .06, .04, .12, S3P.shld);
    });
    M.box(0, -.32, -.2, .16, .05, .28, S3P.pwr);
    M.box(0, .3, -.6, .12, .06, .18, S3P.qdrv);
  }},
  ground: {label: "Ground vehicle", build(M){
    M.box(0, .02, -.05, .4, .12, .78, S3P.hull, {tw: .9, fh: .7});
    M.box(0, .2, .1, .3, .08, .36, S3P.radr, {tw: .75, fw: .8, fh: .8});         // cab
    M.cyl(0, .32, -.35, .04, .2, S3P.wpn, {n: 6});
    M.mirror(() => {
      for(const z of [-.55, .5]) { M.box(.45, -.1, z, .08, .16, .16, S3P.thr); }
      M.box(.3, .12, -.55, .07, .04, .14, S3P.cool);
    });
    M.box(0, -.1, -.4, .2, .03, .2, S3P.pwr);
    M.box(0, .16, -.62, .1, .03, .1, S3P.shld);
  }}
};

// Ship-specific models, built in metres from top, side and front reference views (our own simplified
// shapes, not the game's models). Nose towards +z, x = right, y = up.
const S3_SHIPS = {
  f8c: {label: "Anvil F8C Lightning", match: /f8c|f8_|lightning/, colors: ["#b0b2b4", "#2a2c2e", "#b0302a"], build(M){
    // Fuselage: long low dart, cockpit forward, deepest around the dorsal turret.
    M.loft([[-10.6, 1.3, .45, .3], [-8, 2.2, .85, .25], [-4, 2.5, 1.7, .05], [0, 2.1, 2.1, .15], [4, 1.8, 2.05, 0],
      [8, 1.15, 1.5, -.3], [11, .75, .6, -.85], [13, .14, .14, -1.2]], S3P.hull, {k: .62});
    // Dark dorsal spine plates running from the canopy back to the turret, and behind it.
    M.with("dark", () => {
      M.loft([[3.6, .9, .35, 1.95], [6.5, .75, .3, 1.55], [8.2, .5, .2, .95]], S3P.hull, {k: .8});
      M.loft([[-9.6, .7, .25, .95], [-6.5, 1.1, .3, 1.15], [-4.4, 1.0, .3, 1.75]], S3P.hull, {k: .8});
    });
    M.with("glass", () => M.loft([[7.9, .5, .25, .7], [9.4, .68, .5, .55], [11.2, .55, .38, -.05], [12.5, .25, .16, -.7]], S3P.hull, {k: .5}));
    M.with("dark", () => M.loft([[12.4, .28, .2, -1.2], [13.2, .14, .12, -1.25], [13.5, .02, .02, -1.3]], S3P.radr));
    M.mirror(() => {
      // Forward chine blades either side of the nose: light lower blade with a dark bevel on top.
      M.plate([[1.3, -.3, 13.2], [2.1, -.3, 12.7], [4.4, -.35, 3.4], [1.5, -.35, 3.4]], .2, S3P.hull);
      M.with("dark", () => M.plate([[1.9, -.02, 12.5], [2.3, -.05, 12.1], [4.0, -.1, 4.2], [2.7, -.05, 4.2]], .07, S3P.hull));
      M.box(2.0, -.45, 10.4, .25, .22, .5, S3P.radr);                                                      // chine sensor
      // Main wing: stacked blades, light on top, dark underneath and a little further out.
      M.plate([[2.4, .3, 5.6], [13.4, -1.45, -6.9], [12.5, -1.45, -7.9], [2.6, .3, -1.0]], .17, S3P.hull);
      M.with("dark", () => M.plate([[3.2, -.15, 3.0], [12.1, -1.7, -6.0], [11.4, -1.7, -7.2], [3.4, -.15, -2.4]], .12, S3P.hull));
      M.with("dark", () => M.plate([[6.2, -.2, .6], [11.8, -1.15, -4.6], [11.3, -1.15, -5.0], [6.0, -.2, -.3]], .2, S3P.hull));   // dark leading strip
      M.plate([[3.2, .55, -.8], [8.6, -.3, -4.2], [8.0, -.3, -6.0], [3.2, .55, -4.8]], .14, S3P.hull);                // inner panel
      M.box(9.6, -1.3, -3.1, .25, .1, .5, S3P.radr);                                                                     // wing sensor pod
      // Wing-root intakes with the blue vents (coolers), with a dark vent grille on top.
      M.box(4.3, -.05, -1.4, 1.25, .6, 2.9, S3P.cool, {fw: .8, fh: .75});
      M.with("dark", () => { for(let i = 0; i < 4; i++) M.box(4.3, .6, -.2 - i * .55, .8, .05, .16, S3P.cool); });
      // Rear frame: the loop behind each wing, red along its outer edge.
      M.bar([3.0, 0, -3.4], [9.9, -.15, -6.0], 1.1, .24, S3P.hull);
      M.bar([9.9, -.15, -6.0], [6.2, 0, -12.2], 1.15, .24, S3P.hull);
      M.bar([6.2, 0, -12.2], [2.2, 0, -12.5], 1.1, .24, S3P.hull);
      M.with("stripe", () => { M.bar([10.5, -.15, -6.2], [6.8, 0, -12.4], .22, .27, S3P.hull); M.bar([9.0, -.1, -5.3], [10.5, -.15, -6.2], .22, .27, S3P.hull); });
      // Engines inside the frame, with dark housings.
      M.with("dark", () => M.loft([[-10.3, .95, .85, .25], [-7.2, 1.0, .9, .25], [-5.8, .7, .6, .3]], S3P.thr, {k: .7, x: 3.6}));
      M.cyl(3.6, .25, -10.3, .7, .35, S3P.thr, {r2: .75});
      M.cyl(1.4, .2, -10.6, .55, .55, S3P.thr, {r2: .5});
      // Fins: small dorsal pair, big canted ventral pair.
      M.plate([[1.6, 1.2, -7.0], [1.9, 2.6, -8.6], [1.9, 2.6, -9.6], [1.6, 1.2, -10.3]], .09, S3P.shld, "x");
      M.with("dark", () => M.hex([[2.2, -.6, -7.6], [3.9, -3.0, -10.0], [3.9, -3.0, -11.0], [2.2, -.6, -11.0],
             [2.35, -.6, -7.6], [4.05, -3.0, -10.0], [4.05, -3.0, -11.0], [2.35, -.6, -11.0]], S3P.shld));
      // Guns: two under each wing, one each side under the nose, all in dark housings.
      M.with("dark", () => {
        M.cyl(8.1, -1.55, -2.2, .17, 1.3, S3P.wpn, {r2: .12}); M.cyl(9.4, -1.8, -3.2, .17, 1.3, S3P.wpn, {r2: .12});
        M.box(8.1, -1.4, -3.4, .3, .2, .6, S3P.wpn); M.box(9.4, -1.65, -4.4, .3, .2, .6, S3P.wpn);
        M.cyl(2.2, -2.3, 7.6, .15, 1.3, S3P.wpn, {r2: .11});
        M.box(2.2, -2.0, 7.3, .3, .32, 1.0, S3P.wpn, {fw: .8});
      });
      M.box(1.6, -1.4, 0, .5, .3, 2.6, S3P.hull, {fw: .7});                                                // belly fairings
    });
    // Dorsal turret: dark ring, light housing, twin guns.
    M.with("dark", () => M.cyl(0, 2.1, -2.6, 2.05, .3, S3P.wpn, {n: 32, axis: "y", r2: 1.9}));
    M.cyl(0, 2.45, -2.6, 1.55, .12, S3P.wpn, {n: 32, axis: "y"});
    M.box(0, 2.95, -2.6, .85, .35, 1.25, S3P.wpn, {tw: .7});
    M.with("dark", () => { M.cyl(.45, 3.0, -1.0, .1, 1.25, S3P.wpn, {r2: .08}); M.cyl(-.45, 3.0, -1.0, .1, 1.25, S3P.wpn, {r2: .08}); });
    // Internals placed under the skin, so a lit system shows where it sits.
    M.box(0, -1.6, 1, 1.1, .4, 2.2, S3P.pwr);
    M.box(0, 1.25, -6.5, .9, .35, 1.6, S3P.qdrv);
  }},
  arrow: {label: "Anvil Arrow", match: /arrow/, colors: ["#8a8d90", "#2b2e31", "#c8322a"], build(M){
    // Flying-wing dart: wide swept delta, slim spine, one big engine, canted V tails.
    M.loft([[-4.9, .45, .45, .15], [-2.9, .9, .6, .2], [1, 1.5, .75, .2], [5, 1.15, .65, .1], [8.5, .55, .4, -.05], [9.9, .12, .12, -.1]], S3P.hull, {k: .5});
    M.with("glass", () => M.loft([[2.5, .45, .25, .9], [5.5, .55, .35, .75], [7.6, .25, .15, .45]], S3P.radr));   // canopy
    M.with("dark", () => M.loft([[-3.6, .5, .2, .7], [-.5, .8, .3, .8], [2.6, .5, .25, .85]], S3P.hull, {k: .8}));   // dark spine
    M.cyl(0, .2, -4.1, .62, .9, S3P.thr, {r2: .55});
    M.mirror(() => {
      M.plate([[.9, .15, 6.9], [6.9, -.35, -6.5], [4.8, -.25, -4.1], [1.4, .15, -2.6]], .14, S3P.hull);  // main wing
      M.with("dark", () => M.plate([[1.2, .18, 2.5], [3.8, .05, -2], [3.2, .1, -3.6], [1.2, .2, -3.5]], .18, S3P.cool));   // intake/vent blocks
      M.with("stripe", () => M.bar([1.6, .3, 5.0], [5.8, -.15, -4.6], .12, .16, S3P.hull));                 // red wing pinstripe
      // Canted tail fins rising outward.
      M.hex([[.75, .35, -1.6], [3.0, 2.3, -5.6], [2.3, 1.9, -6.4], [.7, .4, -5.2],
             [.95, .35, -1.6], [3.2, 2.3, -5.6], [2.5, 1.9, -6.4], [.9, .4, -5.2]], S3P.shld);
      M.with("dark", () => M.hex([[1.2, .75, -3.0], [2.9, 2.25, -5.65], [2.6, 2.1, -6.0], [1.1, .8, -4.2],
             [1.33, .73, -3.0], [3.03, 2.23, -5.65], [2.73, 2.08, -6.0], [1.23, .78, -4.2]], S3P.shld));
      M.plate([[6.4, -.3, -5.6], [6.9, -.9, -6.4], [6.9, -.9, -6.9], [6.4, -.3, -6.4]], .08, S3P.hull, "x");   // tip hook
      M.cyl(2.4, -.55, 1.2, .14, 1.1, S3P.wpn, {n: 6}); M.cyl(4.2, -.5, -1.6, .12, 1.0, S3P.wpn, {n: 6});
    });
    M.box(0, -.55, .5, .6, .2, 1.3, S3P.pwr); M.box(0, .75, -1.5, .45, .2, .8, S3P.qdrv);
    M.cyl(0, 1.1, .3, .45, .12, S3P.wpn, {n: 10});
  }},
  f7cm: {label: "Anvil F7C-M Super Hornet", match: /f7c_?m|super_?hornet|hornet/, colors: ["#b8b8b8", "#2a2c2e", "#8a8e92"], build(M){
    // Boxy nose, round hub with a ball turret, swept wings, twin tail booms joined by a stabiliser.
    M.loft([[-.5, 2.6, 1.6, 0], [4, 1.5, 1.5, -.1], [11, 1.25, 1.25, -.3], [13.8, .9, .7, -.5], [14.2, .5, .4, -.55]], S3P.hull, {k: .3});
    M.with("glass", () => M.loft([[6.4, .8, .3, 1.2], [9.5, .95, .45, 1.05], [11.8, .6, .2, .7]], S3P.radr));   // canopy
    M.with("dark", () => M.loft([[11.6, 1.0, .9, -.35], [13.2, .85, .65, -.5], [14.3, .45, .38, -.55]], S3P.radr, {k: .4}));   // dark nose
    M.loft([[-3.6, 2.4, 1.6, 0], [-1.5, 3.2, 1.9, .1], [1.5, 3.2, 1.9, .1], [3.6, 2.2, 1.5, 0]], S3P.hull, {k: .7});  // hub
    M.with("dark", () => M.cyl(0, 1.9, .9, 1.7, .25, S3P.wpn, {axis: "y", n: 32, r2: 1.5}));
    M.with("glass", () => M.loft([[-.2, .7, .5, 2.2], [.9, .9, .7, 2.3], [2.0, .6, .45, 2.2]], S3P.wpn, {k: .45}));   // ball turret
    M.cyl(.35, 2.6, 2.2, .1, .9, S3P.wpn, {n: 6}); M.cyl(-.35, 2.6, 2.2, .1, .9, S3P.wpn, {n: 6});
    M.with("dark", () => M.box(0, 0, -5.6, 1.6, 1.1, 3.0, S3P.thr, {fw: .9}));                            // engine block
    M.cyl(0, 0, -8.7, .95, .35, S3P.thr);
    M.mirror(() => {
      M.plate([[1.6, .5, 7.3], [4.9, .4, 5.5], [4.7, .4, 3.1], [1.6, .5, 3.6]], .12, S3P.hull);         // canards
      M.plate([[2.6, .2, 2.6], [12.9, -1.6, -.4], [12.6, -1.6, -2.4], [2.6, .2, -2.2]], .18, S3P.hull);   // wings
      M.with("stripe", () => M.bar([4.5, .12, 1.95], [11.5, -1.3, -.1], .18, .2, S3P.hull));
      M.with("dark", () => M.plate([[3.0, .3, -.6], [8.0, -.6, -1.3], [8.0, -.6, -2.2], [3.0, .3, -2.1]], .2, S3P.hull));
      M.with("dark", () => M.box(2.4, .2, 4.5, .7, .9, 1.1, S3P.cool, {fw: .85}));                        // intakes
      M.cyl(12.4, -1.9, -1.2, .16, 1.2, S3P.wpn, {n: 6}); M.cyl(7.5, -1.4, -.8, .16, 1.0, S3P.wpn, {n: 6});
      // Tail booms rising aft, stabiliser between them.
      M.hex([[2.7, -.1, -1.8], [3.6, 2.6, -14.1], [4.5, 2.6, -14.1], [3.9, -.1, -1.8],
             [2.7, .7, -1.8], [3.6, 3.2, -14.1], [4.5, 3.2, -14.1], [3.9, .7, -1.8]], S3P.shld);
    });
    M.plate([[-3.9, 2.2, -10.1], [3.9, 2.2, -10.1], [3.9, 2.2, -11], [-3.9, 2.2, -11]], .14, S3P.hull);
    M.box(0, -1.4, 1.5, 1.2, .3, 2, S3P.pwr); M.box(0, .9, -3.5, .8, .3, 1.1, S3P.qdrv);
  }},
  freelancer: {label: "MISC Freelancer MIS", match: /freelancer/, colors: ["#7a7c5e", "#3a3c30", "#c8a030"], build(M){
    // Rounded tube hull, wider cargo section aft, engine nacelles on the flanks with drooping wings.
    M.loft([[-18.4, 3.4, 2.6, -.2], [-4, 3.7, 3.0, -.2], [2, 3.2, 2.9, 0], [9, 3.0, 2.7, .1], [14, 2.6, 2.3, .1], [17.5, 1.9, 1.6, -.2], [19, .9, .8, -.4]], S3P.hull, {k: .78});
    M.with("glass", () => M.loft([[13.5, 1.3, .5, 2.1], [16.2, 1.2, .5, 1.6], [18, .6, .3, .8]], S3P.radr));   // canopy
    M.with("dark", () => { M.loft([[-17.6, 2.6, .5, 2.5], [-9, 2.8, .6, 2.85], [-2, 2.4, .5, 2.75]], S3P.hull, {k: .85}); M.loft([[8, 2.4, .4, 2.6], [12.5, 2.0, .45, 2.25]], S3P.hull, {k: .85}); });
    M.with("stripe", () => { M.box(2.9, 1.2, 9.5, .3, .9, .25, S3P.hull); M.box(-2.9, 1.2, 9.5, .3, .9, .25, S3P.hull); });
    M.with("dark", () => M.box(0, 3.1, -5.8, 2.2, .45, 3.8, S3P.hull));                                  // raised cargo roof
    M.cyl(0, 3.9, -12.5, .7, .4, S3P.wpn, {n: 10}); M.cyl(.3, 4.1, -11.3, .1, .9, S3P.wpn, {n: 6}); M.cyl(-.3, 4.1, -11.3, .1, .9, S3P.wpn, {n: 6});
    M.mirror(() => {
      M.loft([[-17, 1.1, 1.0, .6], [-15, 1.5, 1.3, .6], [-1, 1.5, 1.3, .6], [.5, 1.0, .9, .6]], S3P.thr, {k: .75, x: 6.4});   // nacelle
      M.with("dark", () => M.cyl(6.4, .6, -16.6, 1.05, .6, S3P.thr, {r2: 1.25}));
      M.with("stripe", () => M.plate([[7.6, 1.9, -4], [8.0, 1.75, -4], [8.0, 1.75, -9], [7.6, 1.9, -9]], .05, S3P.hull));
      M.cyl(4.6, .6, -6.5, .6, .9, S3P.cool, {n: 8});                                                   // nacelle pylon
      M.plate([[7.9, -.4, -7.6], [11.6, -2.0, -10.7], [11.6, -2.0, -18.4], [7.9, -.4, -18.4]], .14, S3P.hull);   // wings
      M.box(3.6, .2, 4.2, .5, .5, .6, S3P.wpn);
      M.cyl(4.2, .2, 4.6, .12, .9, S3P.wpn, {n: 6});
      M.box(2.6, -2.6, 6, .5, .3, 3, S3P.shld);
    });
    M.box(0, -2.9, 3, 1.4, .3, 3.2, S3P.pwr); M.box(0, 2.7, 6, .8, .35, 1.4, S3P.qdrv);
  }},
  hermes: {label: "RSI Hermes", match: /hermes/, colors: ["#6a8eb0", "#22303c", "#c8d0d8"], build(M){
    // Wide lozenge hull, blunt bow, narrow aft spine, two engine nacelles on pylons.
    M.loft([[-35.5, 5, 2.5, .8], [-20, 6.2, 3.6, .5], [-14, 9, 4.6, .3], [2, 15, 5, 0], [12, 16.5, 5, 0], [27, 12, 4.6, 0], [33, 9, 3.6, -.3], [36.5, 5.5, 1.8, -.5]], S3P.hull, {k: .3});
    M.box(0, -5.4, -1, 6.5, .8, 21, S3P.pwr);                                                         // keel
    M.box(0, 5.6, 11, 3, .9, 5, S3P.radr, {tw: .7, fw: .7});                                           // bridge
    M.with("glass", () => M.box(0, 6.0, 15.6, 2.2, .4, .6, S3P.radr, {fw: .8}));
    M.with("dark", () => { M.box(0, 4.8, -10, 8, .4, 10, S3P.hull); M.mirror(() => M.box(9, 4.2, 18, 3.5, .35, 7, S3P.hull)); });
    M.with("stripe", () => M.mirror(() => M.bar([13.5, 3.8, 6], [7, 3.8, 30], .6, .2, S3P.hull)));
    M.cyl(0, 6.0, -3, 1.6, .3, S3P.wpn, {n: 12}); M.cyl(0, 5.8, 22, 1.4, .3, S3P.wpn, {n: 12});
    M.box(0, 4.3, -27, 2.5, .8, 6, S3P.qdrv);
    M.mirror(() => {
      M.box(22, 0, -22.5, 3.6, 3.2, 14.5, S3P.thr, {fw: .75, fh: .8});                                // nacelles
      M.with("dark", () => M.box(22, 3.1, -24, 2.4, .35, 10, S3P.thr));
      M.with("stripe", () => M.box(25.4, 1.2, -14, .3, .6, 2.6, S3P.thr));
      M.box(14, 0, -16, 7, .8, 3.5, S3P.cool);                                                          // pylons
      M.cyl(22, 0, -37.5, 2.5, .6, S3P.thr, {n: 8});
      M.cyl(26.5, 2.5, -20, .25, 6, S3P.shld, {n: 6});                                                  // antenna rails
    });
  }},
  perseus: {label: "RSI Perseus", match: /perseus/, colors: ["#8a8e94", "#2a2c30", "#b0302a"], build(M){
    // Long arrowhead gunship: pointed bow, side gun decks, swept fins, tall bridge, four stacked nacelles.
    M.loft([[-45, 8, 5, 0], [-22, 10, 6, 0], [-5, 15, 6.5, 0], [10, 14, 6, 0], [30, 9, 5, 0], [44, 4, 3, -.5], [50, .5, .5, -1]], S3P.hull, {k: .35});
    M.box(0, 8, -8, 5, 2.4, 17, S3P.radr, {tw: .8, fw: .8});                                          // bridge superstructure
    M.with("glass", () => M.box(0, 9.4, 8.6, 3.2, .7, .6, S3P.radr, {fw: .8}));
    M.with("dark", () => { M.loft([[-30, 4, .6, 6.2], [0, 7, .8, 6.6], [25, 4, .6, 5.2]], S3P.hull, {k: .85}); M.box(0, 10.6, -8, 3.5, .3, 12, S3P.radr); });
    M.with("stripe", () => M.mirror(() => M.bar([4, 3.2, 44], [11.5, 4.6, 22], .7, .25, S3P.hull)));
    M.cyl(0, 7, 30, 2.2, .5, S3P.wpn, {n: 14}); M.box(0, 8, 30, 1.5, .8, 2, S3P.wpn);                  // bow turret
    M.cyl(.6, 8.2, 33, .25, 3, S3P.wpn, {n: 6}); M.cyl(-.6, 8.2, 33, .25, 3, S3P.wpn, {n: 6});
    M.cyl(0, -7, -15, 2.2, .5, S3P.wpn, {n: 14});                                                    // belly turret
    M.box(0, -6.5, 5, 6, .6, 12, S3P.pwr); M.box(0, 5, -35, 4, 1.2, 6, S3P.qdrv);
    M.mirror(() => {
      M.with("dark", () => M.box(14, 0, 9, 3, 3, 8, S3P.wpn));                                             // side gun decks
      M.with("dark", () => { M.cyl(15.5, 1.4, 19, .5, 3, S3P.wpn); M.cyl(15.5, -1.4, 19, .5, 3, S3P.wpn); });
      M.plate([[12, 1, -2], [28, 1.5, -23], [27, 1.5, -26], [12, 1, -24]], .5, S3P.hull);              // swept fins
      M.with("dark", () => M.box(14.6, 3.2, -38, 5, 2.4, 12.5, S3P.thr, {fw: .8}));                       // upper nacelle
      M.cyl(14.6, 3.2, -51, 2.0, .6, S3P.thr); M.cyl(13.5, -4.2, -51, 1.9, .6, S3P.thr);
      M.box(13.5, -4.2, -38, 4.5, 2.4, 12.5, S3P.thr, {fw: .8});                                       // lower nacelle
      M.box(11, -.5, -30, 3, 4.5, 4, S3P.cool);
      M.plate([[14, 5.6, -30], [15, 11, -34], [15, 11, -38], [14, 5.6, -40]], .3, S3P.shld, "x");      // fins top
      M.plate([[13, -6.6, -30], [14, -11, -34], [14, -11, -38], [13, -6.6, -40]], .3, S3P.shld, "x");  // fins bottom
    });
  }},
  eclipse: {label: "Aegis Eclipse", match: /eclipse/, colors: ["#5a5e64", "#202224", "#3a6ab0"], build(M){
    // Stealth bomber: flat delta with an open cut-out behind each leading edge, slim centre body.
    M.loft([[-6.9, 1.5, .55, .1], [-4, 2.25, .8, .15], [0, 2.25, .85, .1], [3.5, 1.8, .7, 0], [5.5, 1.0, .5, -.1], [6.75, .25, .2, -.2]], S3P.hull, {k: .3});
    M.with("glass", () => M.loft([[2.5, .55, .2, .7], [4.4, .5, .25, .5], [5.6, .2, .1, .25]], S3P.radr));
    M.with("dark", () => M.loft([[-6.5, 1.0, .2, .65], [-2, 1.4, .3, .9], [2.4, .8, .2, .75]], S3P.hull, {k: .85}));
    M.mirror(() => {
      M.plate([[1.6, .05, 4.6], [12.1, -.6, -3.8], [10.6, -.5, -4.4], [2.2, .05, -1.0]], .14, S3P.hull);   // leading wing
      M.plate([[4.0, -.15, -4.2], [11.8, -.55, -4.0], [11.8, -.55, -6.7], [4.0, -.15, -6.7]], .14, S3P.hull); // rear wing strip
      M.with("dark", () => M.plate([[2.0, .0, -1.0], [4.2, -.1, -1.7], [4.2, -.1, -6.7], [2.0, .0, -6.7]], .2, S3P.cool));
      M.with("stripe", () => M.bar([2.4, .14, 3.6], [11.4, -.48, -3.6], .1, .16, S3P.hull));
      M.box(7.5, -.45, -5.4, .9, .2, 1, S3P.wpn);                                                            // bomb bays
      M.box(1.9, .3, -6.0, .45, .2, .9, S3P.thr);
    });
    M.box(0, -.65, -1, .9, .2, 2, S3P.pwr); M.box(0, .75, -3.5, .7, .2, 1.2, S3P.qdrv);
  }},
  ironclad: {label: "Drake Ironclad", match: /ironclad/, colors: ["#8e9296", "#303235", "#d8a020"], build(M){
    // Long flat cargo slab, split bow with two prongs, superstructure aft, three big engines on top.
    M.box(0, 0, -6, 18, 3.2, 44, S3P.hull);                                                        // cargo slab
    M.mirror(() => {
      M.box(12, .3, 45, 6, 3.6, 9, S3P.hull, {fw: .85});                                         // bow prongs
      M.cyl(13, 5.5, 47, .3, 3, S3P.radr, {n: 6});
      M.box(19.5, -.8, -4, 1.4, 2.2, 36, S3P.cool);                                              // side rails
      M.box(15, -4.6, 10, 2, 1.4, 4, S3P.pwr); M.box(15, -4.6, -25, 2, 1.4, 4, S3P.pwr);         // landing legs
    });
    M.box(0, 1.2, 40, 6, 2, 5, S3P.hull);
    M.with("dark", () => { M.box(0, 5, -30, 13, 1.8, 16, S3P.hull, {tw: .9}); for(const z of [28, 12, -4, -20]) M.box(0, 3.3, z, 15, .25, .6, S3P.hull); });   // aft superstructure, deck ribs
    M.with("stripe", () => M.mirror(() => M.box(18.2, 2.2, 48, .3, .9, 4, S3P.hull)));
    M.with("glass", () => M.box(15.5, 6.4, -33.2, 2.6, .9, .3, S3P.radr));
    M.box(15.5, 6, -42, 4, 3, 9, S3P.radr, {fw: .7});                                           // bridge pod
    M.with("dark", () => { for(const x of [-10, 0, 10]) M.cyl(x, 8.5, -45, 3.6, 12, S3P.thr, {n: 24, r2: 3.2}); });       // engines
    M.cyl(0, 4, 10, 1.6, .4, S3P.wpn, {n: 12}); M.cyl(0, 4, -12, 1.6, .4, S3P.wpn, {n: 12});
    // Deck detail: cargo grid hatches, two loading cranes, armour ribs down the flanks.
    M.with("dark", () => { for(const z of [20, 4, -12]) for(const x of [-8, 8]) M.box(x, 3.35, z, 6, .2, 6, S3P.hull); });
    M.mirror(() => {
      M.box(13, 5.5, 22, .8, 2.5, .8, S3P.hull); M.bar([13, 7.8, 22], [6, 7.8, 14], .9, .4, S3P.hull);
      for(const z of [30, 18, 6, -6, -18, -30]) M.box(18.3, .2, z, .6, 2.8, 1.2, S3P.hull);
      M.with("stripe", () => M.box(18.2, 2.4, 0, .3, .3, 38, S3P.hull));
    });
    M.box(0, 7.2, -22, 3, .8, 4, S3P.qdrv); M.box(-12, 7.2, -22, 1.5, .8, 6, S3P.shld);
  }},
  liberator: {label: "Anvil Liberator", match: /liberator/, colors: ["#9a8462", "#3e352b", "#d07a2a"], build(M){
    // Carrier: two tall side hulls with a flight deck between, open hangar under it, round engines aft.
    M.mirror(() => {
      M.box(26, 0, -2, 8, 10, 56, S3P.hull, {fw: .9, fh: .85});                                  // side hulls
      M.box(26, 9.5, 10, 6.5, 1.2, 30, S3P.hull);                                                  // hull tops
      M.with("dark", () => M.cyl(26, 6, -60, 7, 4, S3P.thr, {n: 32}));                              // engines
      M.box(26, -8, 20, 5, 2.5, 20, S3P.cool);
      M.cyl(30, 11.5, 20, 1.3, .3, S3P.wpn, {n: 10}); M.cyl(30, -10.5, -10, 1.3, .3, S3P.wpn, {n: 10});
      M.box(22, -10, 58, 2, 1.5, 4, S3P.radr);
    });
    M.box(0, 4, -4, 18, 1.2, 52, S3P.hull);                                                       // flight deck
    M.box(0, -9, -4, 18, 1, 52, S3P.hull);                                                        // hangar floor
    M.box(0, -2.5, -50, 18, 6, 6, S3P.hull);                                                      // aft bulkhead
    M.box(0, 6.5, -40, 8, 2, 8, S3P.radr, {tw: .8});                                              // tower
    M.with("glass", () => M.box(0, 7.2, -31.8, 6, 1, .3, S3P.radr));
    M.with("dark", () => { M.box(0, 5.3, 10, 4, .1, 40, S3P.hull); M.mirror(() => M.box(26, 10.8, 10, 3, .1, 26, S3P.hull)); });
    M.with("stripe", () => M.mirror(() => M.box(34.1, 4, 30, .2, 1, 20, S3P.hull)));
    M.box(0, -11, 0, 10, 1, 20, S3P.pwr); M.box(0, 2, -40, 6, 1.4, 4, S3P.qdrv); M.box(0, 6, 20, 4, .3, 6, S3P.shld);
  }},
  /*@MODELS@*/
};

// Pick a stand-in type from the ship's class name (e.g. "AEGS_Gladius").
const S3_MATCH = [
  ["ground", /cyclone|ursa|nova|ballista|spartan|centurion|storm|tumbril|ptv|ranger|nox|dragonfly|hovquad|mule|roc|rover|greycat|lynx|stv|x1|mtc|atls|pulse/],
  ["industrial", /prospector|mole|vulture|reclaimer|orion|arrastra|expanse|srv|vulkan|golem|starfarer|endeavor|nautilus|hull_[a-e]|crucible/],
  ["capital", /carrack|890|polaris|hammerhead|perseus|idris|javelin|kraken|liberator|merchantman|odyssey|pioneer|e1000|ironclad|galaxy|retaliator|eclipse_ii|nautilus|600i|caterpillar|zeus_mk2_es|legionnaire|railen|hercules|m2|a2|c2|valkyrie|banu/],
  ["hauler", /freelancer|constellation|cutlass|c1|corsair|mercury|msr|starlancer|raft|hull|carack_none|zeus|spirit|clipper|reliant|nomad|avenger|titan|cutter|aurora|mustang|300|315|325|350|400i|taurus|andromeda|aquila|phoenix|apollo|cutlass|redeemer|vanguard_hoplite/],
  ["heavy", /vanguard|hornet_f7cm|super_hornet|f7a|ares|scorpius|hurricane|buccaneer|harbinger|sabre_firebird|warlock|paladin|terrapin|retaliator|f8/],
  ["fighter", /gladius|arrow|hornet|sabre|blade|glaive|talon|khartu|mantis|hawk|herald|razor|m50|85x|p52|p72|merlin|archimedes|fury|pulse|defender|gladiator|vulture_none|scythe|lightning|f8c|f7c|guardian|wolf|stinger|cutter/]
];
function s3TypeFor(cls, vtype){
  const lc = (cls || "").toLowerCase();
  for(const [k, sh] of Object.entries(S3_SHIPS)) if(sh.match.test(lc)) return k;
  if(vtype && /ground|gravlev|boat/.test(vtype)) return "ground";
  const c = (cls || "").toLowerCase();
  for(const [t, re] of S3_MATCH) if(re.test(c)) return t;
  return "fighter";
}

// Builds GPU-ready arrays for a ship type: triangles, feature edges, and bounds.
const s3Cache = {};
// Paint colours [light, dark, stripe] as hex; ships can set their own with colors: [...].
function s3Tones(c){ const h = x => [1, 3, 5].map(i => (parseInt(x.slice(i, i + 2), 16) / 255) ** 2.2 * 1.0);
  return (c || ["#c4c8ce", "#3b4048", "#c8322a"]).map(h); }
function s3Model(type){
  if(s3Cache[type]) return s3Cache[type];
  const def = S3_SHIPS[type] || S3_TYPES[type] || S3_TYPES.fighter, M = s3Mesh(); def.build(M);
  const {pos, nor, part} = M;
  if(def.flip){  // model was built nose-backwards: turn it round (mirror z, keep the triangles facing out)
    for(let i = 2; i < pos.length; i += 3){ pos[i] = -pos[i]; nor[i] = -nor[i]; }
    for(let t = 0; t < pos.length; t += 9) for(let k = 0; k < 3; k++){
      [pos[t + 3 + k], pos[t + 6 + k]] = [pos[t + 6 + k], pos[t + 3 + k]]; [nor[t + 3 + k], nor[t + 6 + k]] = [nor[t + 6 + k], nor[t + 3 + k]];
    }
  }
  let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  for(let i = 0; i < pos.length; i += 3) for(let k = 0; k < 3; k++){ mn[k] = Math.min(mn[k], pos[i + k]); mx[k] = Math.max(mx[k], pos[i + k]); }
  // Scale to fit a unit box, so every model draws at the same size whatever units it was built in.
  const sc = 2 / Math.max(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]);
  for(let i = 0; i < pos.length; i++) pos[i] *= sc;
  mn = mn.map(v => v * sc); mx = mx.map(v => v * sc);
  // Feature edges: an edge shared by two triangles meeting at a sharp angle, or used by only one.
  const q = v => v.toFixed(4), E = new Map();
  for(let t = 0; t < pos.length / 9; t++){
    // compare face normals (not the smoothed corner normals), so the diagonals of flat quads never count as sharp
    const o = t * 9, u = [pos[o + 3] - pos[o], pos[o + 4] - pos[o + 1], pos[o + 5] - pos[o + 2]], w = [pos[o + 6] - pos[o], pos[o + 7] - pos[o + 1], pos[o + 8] - pos[o + 2]];
    let fn = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const fl = Math.hypot(fn[0], fn[1], fn[2]) || 1; fn = fn.map(v => v / fl);
    for(let e = 0; e < 3; e++){
      const a = t * 3 + e, b = t * 3 + (e + 1) % 3;
      const ka = q(pos[a * 3]) + "," + q(pos[a * 3 + 1]) + "," + q(pos[a * 3 + 2]), kb = q(pos[b * 3]) + "," + q(pos[b * 3 + 1]) + "," + q(pos[b * 3 + 2]);
      const key = ka < kb ? ka + "|" + kb : kb + "|" + ka;
      const n = fn;
      const ex = E.get(key);
      if(ex){ ex.ns.push(n); } else E.set(key, {a, b, ns: [n], p: part[a]});
    }
  }
  const lp = [], lpart = [];
  for(const e of E.values()){
    const sharp = e.ns.length < 2 || e.ns.some((n, i) => i && Math.abs(n[0] * e.ns[0][0] + n[1] * e.ns[0][1] + n[2] * e.ns[0][2]) < .7);
    if(!sharp) continue;
    for(const v of [e.a, e.b]){ lp.push(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]); lpart.push(e.p); }
  }
  // Shield shell: an ellipsoid shaped like the ship's bounds, grown until every vertex is inside it.
  const c = [0, (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2], e = [0, 1, 2].map(k => (mx[k] - mn[k]) / 2);
  e[1] = Math.max(e[1], .32 * Math.max(e[0], e[2]));
  let m = 0;
  for(let i = 0; i < pos.length; i += 3) m = Math.max(m, ((pos[i] - c[0]) / e[0]) ** 2 + ((pos[i + 1] - c[1]) / e[1]) ** 2 + ((pos[i + 2] - c[2]) / e[2]) ** 2);
  const shell = e.map(v => v * Math.sqrt(m) * 1.05);
  return s3Cache[type] = {pos: new Float32Array(pos), nor: new Float32Array(nor), part: new Float32Array(part),
    lpos: new Float32Array(lp), lpart: new Float32Array(lpart), mn, mx, shell, tones: s3Tones(def.colors)};
}

// Shield shell: a sphere, scaled to the ship in the shader.
function s3Sphere(){
  const p = [], la = 24, lo = 40;
  const v = (i, j) => { const th = i / la * Math.PI, ph = j / lo * Math.PI * 2; return [Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)]; };
  for(let i = 0; i < la; i++) for(let j = 0; j < lo; j++){
    const a = v(i, j), b = v(i + 1, j), c = v(i + 1, j + 1), d = v(i, j + 1);
    p.push(...a, ...b, ...c, ...a, ...c, ...d);
  }
  return new Float32Array(p);
}

/* ---------- small matrix helpers ---------- */
const m4 = {
  persp(fov, asp, n, f){ const t = 1 / Math.tan(fov / 2); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]; },
  mul(a, b){ const o = new Array(16); for(let c = 0; c < 4; c++) for(let r = 0; r < 4; r++){ let s = 0; for(let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; },
  look(e, t, u){
    const z = [e[0] - t[0], e[1] - t[1], e[2] - t[2]], zl = Math.hypot(...z); z.forEach((v, i) => z[i] = v / zl);
    const x = [u[1] * z[2] - u[2] * z[1], u[2] * z[0] - u[0] * z[2], u[0] * z[1] - u[1] * z[0]], xl = Math.hypot(...x); x.forEach((v, i) => x[i] = v / xl);
    const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
    return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0,
      -(x[0] * e[0] + x[1] * e[1] + x[2] * e[2]), -(y[0] * e[0] + y[1] * e[1] + y[2] * e[2]), -(z[0] * e[0] + z[1] * e[1] + z[2] * e[2]), 1];
  }
};

/* ---------- shaders ---------- */
const S3_HULL_VS = `attribute vec3 aP;attribute vec3 aN;attribute float aK;uniform mat4 uVP;uniform vec3 uEye;
varying vec3 vN;varying vec3 vP;varying float vK;varying vec3 vV;
void main(){vN=aN;vP=aP;vK=aK;vV=normalize(uEye-aP);gl_Position=uVP*vec4(aP,1.);}`;
const S3_HULL_FS = `precision mediump float;varying vec3 vN;varying vec3 vP;varying float vK;varying vec3 vV;
uniform vec3 uA;uniform vec3 uBase;uniform vec3 uTone[3];uniform vec4 uPart[8];uniform float uHealth;uniform float uFlash;uniform float uT;uniform float uLight;uniform float uOn;
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec4 part(float k){vec4 r=uPart[0];for(int i=1;i<8;i++){if(abs(k-float(i))<.5)r=uPart[i];}return r;}
void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;
float tone=floor((vK+.5)/10.);float pk=vK-tone*10.;
vec3 L=normalize(vec3(.4,.8,.45));vec3 L2=normalize(vec3(-.5,-.55,-.4));
float d=max(dot(n,L),0.);float d2=max(dot(n,L2),0.);float fr=pow(1.-max(dot(n,vV),0.),2.5);
vec3 H=normalize(L+vV);float sp=pow(max(dot(n,H),0.),tone>2.5?90.:28.);
// panel seams: a grid on the two axes facing the camera most, cells shaded a little differently
vec3 an=abs(n);vec2 uv=an.x>an.y&&an.x>an.z?vP.zy:(an.y>an.z?vP.xz:vP.xy);uv*=vec2(3.,4.5);
vec2 g=abs(fract(uv)-.5);float cell=h3(vec3(floor(uv),tone));
float seam=smoothstep(.485,.495,g.x)*step(.4,h3(vec3(floor(uv)+.5,1.)))+smoothstep(.485,.495,g.y)*step(.3,cell);
// second, finer level of panel lines inside some of the big panels, plus small hatches and grime
vec2 uv2=uv*2.6;vec2 g2=abs(fract(uv2)-.5);float c2=h3(vec3(floor(uv2),tone+3.));
float seam2=(smoothstep(.47,.49,g2.x)*step(.55,c2)+smoothstep(.47,.49,g2.y)*step(.62,h3(vec3(floor(uv2)+.3,2.))))*step(.35,cell);
vec2 f2=fract(uv2)-.5;float hatch=step(.93,c2)*step(abs(f2.x),.28)*step(abs(f2.y),.18)*step(.5,fract((f2.x+.28)*9.));
float grime=n3(vP*7.)*.6+n3(vP*23.)*.4;
// panel edges catch the light on one side and fall in shadow on the other (fake bevel)
float bev=(smoothstep(.43,.485,g.x)-smoothstep(.485,.5,g.x))*sign(fract(uv.x)-.5)+(smoothstep(.43,.485,g.y)-smoothstep(.485,.5,g.y))*sign(fract(uv.y)-.5);
vec3 alb=tone<.5?uTone[0]:(tone<1.5?uTone[1]:(tone<2.5?uTone[2]:vec3(.03,.05,.08)));
alb*=.93+.12*cell;
if(tone<2.5){alb*=1.-min(seam,1.)*.42;alb*=1.-min(seam2,1.)*.22;alb*=1.-hatch*.35;alb*=.9+.14*grime;alb*=1.+bev*.06;}
vec3 amb=mix(vec3(.22,.23,.26),vec3(.30,.33,.38),n.y*.5+.5)*mix(uBase*2.,vec3(1.),.6);
vec3 c=alb*(amb+vec3(1.,.97,.92)*d*.95+vec3(.55,.6,.7)*d2*.75)*uLight;
c+=alb*max(dot(n,vV),0.)*.32*uLight; // soft headlight so every angle reads, underside included
c+=vec3(1.)*sp*(tone>2.5?.9:.22)*uLight;
c+=uA*fr*(tone>2.5?.25:.35)*uOn;
vec4 p=part(pk);
if(pk>2.5&&pk<3.5&&n.z<-.55&&p.a<.01)c=mix(c,uA*1.3*(.85+.15*sin(uT*40.+vP.x*30.)),uOn*smoothstep(.55,.9,-n.z));
c=mix(c,p.rgb*(.45+.55*d)+p.rgb*fr*.6,p.a*.9);
float s=n3(vP*5.)*.65+n3(vP*13.)*.35;
float burn=smoothstep(uHealth-.02,uHealth+.06,s*.95);
c=mix(c,vec3(.05,.04,.035),burn*.85);
float edge=1.-smoothstep(.0,.05,abs(s*.95-uHealth-.02));
c+=vec3(1.,.4,.1)*edge*step(uHealth,.98)*.9;
c+=vec3(1.,.45,.3)*uFlash*.45;
gl_FragColor=vec4(c,1.);}`;
const S3_LINE_VS = `attribute vec3 aP;attribute float aK;uniform mat4 uVP;varying float vK;void main(){vK=aK;gl_Position=uVP*vec4(aP,1.);gl_Position.z-=.002*gl_Position.w;}`;
const S3_LINE_FS = `precision mediump float;varying float vK;uniform vec3 uA;uniform vec4 uPart[8];uniform float uOn;
vec4 part(float k){vec4 r=uPart[0];for(int i=1;i<8;i++){if(abs(k-float(i))<.5)r=uPart[i];}return r;}
void main(){float pk=vK-floor((vK+.5)/10.)*10.;vec4 p=part(pk);vec3 c=mix(uA*(.35+.65*uOn),p.rgb,p.a);float a=mix(.28,1.,p.a);gl_FragColor=vec4(c*a,a);}`;
const S3_SH_VS = `attribute vec3 aP;uniform mat4 uVP;uniform vec3 uS;uniform vec3 uC;varying vec3 vD;varying vec3 vW;
void main(){vD=aP;vW=aP*uS+uC;gl_Position=uVP*vec4(vW,1.);}`;
const S3_SH_FS = `precision mediump float;varying vec3 vD;varying vec3 vW;uniform vec3 uEye;uniform float uF[4];uniform float uHit[4];uniform int uN;
uniform vec3 uA;uniform vec3 uWarn;uniform vec3 uBad;uniform float uT;uniform vec3 uRip;uniform float uRipT;uniform float uFront;
vec3 col(float f){return f>.5?uA:f>.25?uWarn:uBad;}
void main(){vec3 d=normalize(vD);
float f;float hit;vec3 ctr;
if(uN==1){f=uF[0];hit=uHit[0];}
else if(uN==2){if(d.z>=0.){f=uF[0];hit=uHit[0];}else{f=uF[1];hit=uHit[1];}}
else{float ax=abs(d.x),az=abs(d.z);
if(az>=ax){if(d.z>=0.){f=uF[0];hit=uHit[0];}else{f=uF[1];hit=uHit[1];}}
else{if(d.x<0.){f=uF[2];hit=uHit[2];}else{f=uF[3];hit=uHit[3];}}}
vec3 v=normalize(uEye-vW);vec3 nn=normalize(vW);
float fr=pow(1.-abs(dot(nn,v)),2.2);
float g1=smoothstep(.93,1.,abs(sin(atan(d.z,d.x)*12.)))*.5;float g2=smoothstep(.95,1.,abs(sin(acos(clamp(d.y,-1.,1.))*10.)))*.5;
float grid=max(g1,g2)*(.3+.7*fr);
vec3 c=col(f);
float a=(fr*.5+grid*.22)*(.12+.88*f)+.015*f;
float seam=0.;if(uN==4){seam=smoothstep(.99,1.,1.-abs(abs(d.x)-abs(d.z)))*.22;}else if(uN==2){seam=smoothstep(.97,1.,1.-abs(d.z))*.4;}
a+=seam*f;
if(f<.02){a=fr*.08+grid*.05;c=uBad;}
float age=uRipT;float ang=acos(clamp(dot(d,uRip),-1.,1.));
float ring=exp(-pow((ang-age*2.6)*7.,2.))*max(0.,1.-age)*.9;
float glow=exp(-ang*ang*8.)*max(0.,1.-age*1.8)*.6;
float h=clamp(ring+glow,0.,2.);
c=mix(c,vec3(1.),min(h*.4,.45));a+=h*.6;
a+=hit*.1;
a=clamp(a*uFront,0.,1.);
gl_FragColor=vec4(c*a,a*.85);}`;

/* ---------- view ---------- */
class ShipView {
  constructor(host, o = {}){
    this.host = host; this.big = !!o.big;
    this.cv = document.createElement("canvas"); this.cv.className = "s3cv";
    host.appendChild(this.cv);
    const gl = this.cv.getContext("webgl", {antialias: true, alpha: true, premultipliedAlpha: true});
    this.ok = !!gl;
    if(!gl) return;
    this.gl = gl;
    const prog = (vs, fs) => { const p = gl.createProgram();
      for(const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]){ const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh);
        if(!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh)); gl.attachShader(p, sh); }
      gl.linkProgram(p); if(!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for(let i = 0; i < n; i++){ const nm = gl.getActiveUniform(p, i).name.replace(/\[0\]$/, ""); u[nm] = gl.getUniformLocation(p, nm); }
      return {p, u, a: k => gl.getAttribLocation(p, k)}; };
    try{
      this.ph = prog(S3_HULL_VS, S3_HULL_FS); this.pl = prog(S3_LINE_VS, S3_LINE_FS); this.ps = prog(S3_SH_VS, S3_SH_FS);
    }catch(e){ console.warn("3D ship view:", e); this.ok = false; return; }
    this.sph = this.buf(s3Sphere()); this.sphN = s3Sphere().length / 3;
    this.yaw = o.yaw ?? -.7; this.pitch = .38; this.spin = o.spin ?? 1; this.zoom = o.zoom ?? 1;
    this.type = null; this.st = {faces: null, level: null, health: null, ann: {}, on: true};
    this.hit = [0, 0, 0, 0]; this.rip = [0, 0, 1]; this.ripT = 9; this.flash = 0;
    this.cols = null; this.colT = 0; this.last = 0; this.dirty = true;
    this.setType("fighter");
    if(o.drag) this.dragOn();
    this.vis = true;
    if("IntersectionObserver" in window) new IntersectionObserver(es => { this.vis = es.some(e => e.isIntersecting); if(this.vis) this.kick(); }).observe(host);
    this.cv.addEventListener("webglcontextlost", e => { e.preventDefault(); this.lost = true; });
    this.kick();
  }
  buf(arr){ const gl = this.gl, b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW); return b; }
  setType(t){
    if(!this.ok || t === this.type) return;
    this.type = t; const m = s3Model(t), gl = this.gl;
    for(const k of ["bp", "bn", "bk", "blp", "blk"]) if(this[k]) gl.deleteBuffer(this[k]);
    this.bp = this.buf(m.pos); this.bn = this.buf(m.nor); this.bk = this.buf(m.part); this.blp = this.buf(m.lpos); this.blk = this.buf(m.lpart);
    this.tones = new Float32Array(m.tones.flat()); this.nTri = m.pos.length / 3; this.nLine = m.lpos.length / 3;
    this.ctr = [0, (m.mn[1] + m.mx[1]) / 2, (m.mn[2] + m.mx[2]) / 2];
    this.shell = m.shell;
    this.dirty = true; this.kick();
  }
  dragOn(){
    let pd = null;
    this.cv.addEventListener("pointerdown", e => { pd = {x: e.clientX, y: e.clientY, yaw: this.yaw, pitch: this.pitch}; this.cv.setPointerCapture(e.pointerId); this.held = true; });
    this.cv.addEventListener("pointermove", e => { if(!pd) return;
      this.yaw = pd.yaw - (e.clientX - pd.x) * .01; this.pitch = Math.max(-1.2, Math.min(1.3, pd.pitch + (e.clientY - pd.y) * .008)); this.kick(); });
    const up = e => { if(pd && e.type === "pointerup" && Math.hypot(e.clientX - pd.x, e.clientY - pd.y) < 6) this.onTap?.();
      pd = null; this.held = false; this.idleAt = performance.now(); };
    this.cv.addEventListener("pointerup", up); this.cv.addEventListener("pointercancel", up);
    this.cv.style.touchAction = "none";
  }
  // Called with each telemetry frame. Works out hits from what dropped since the last frame.
  update(s){
    if(!this.ok) return;
    const p = this.st, now = performance.now();
    const dirs = {1: [[0, 0, 1]], 2: [[0, 0, 1], [0, 0, -1]], 4: [[0, 0, 1], [0, 0, -1], [-1, 0, 0], [1, 0, 0]]};
    if(s.faces && p.faces && s.faces.length === p.faces.length){
      let big = -1, bd = .004;
      // Shields also drain and regenerate smoothly, so only a sudden drop in one frame counts as a hit.
      s.faces.forEach((f, i) => { const d = (p.faces[i] ?? f) - f; if(d > .015){ this.hit[i] = 1; if(d > bd){ bd = d; big = i; } } });
      if(big >= 0 && !(now - this.ripAt < 280)){ this.ripple((dirs[s.faces.length] || dirs[1])[big] || [0, 0, 1], s.faces.length === 1); }
    }
    if(s.health != null && p.health != null && s.health < p.health - .002 && !(now - this.flashAt < 300)){ this.flash = 1; this.flashAt = now; if(!s.faces || s.faces.every(f => f < .02)) this.ripple(null, true); }
    const hitNow = /flashing|on/.test(s.ann?.hit || "") && !/nominal|off/.test(s.ann?.hit || "");
    if(hitNow && !p.hitOn && now - this.ripAt > 600) this.ripple(null, true);
    this.st = {...s, hitOn: hitNow};
    this.dirty = true; this.kick();
  }
  ripple(dir, random){
    if(!dir || random){ const a = Math.random() * Math.PI * 2, e = (Math.random() - .5) * .9; dir = dir && !random ? dir : [Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)]; }
    this.rip = dir; this.ripT = 0; this.ripAt = performance.now();
  }
  colors(){
    const now = performance.now();
    if(this.cols && now - this.colT < 1000) return this.cols;
    this.colT = now;
    const cs = getComputedStyle(document.body), c = ShipView.cx || (ShipView.cx = Object.assign(document.createElement("canvas"), {width: 1, height: 1}).getContext("2d", {willReadFrequently: true}));
    const rgb = (v, d) => { c.clearRect(0, 0, 1, 1); c.fillStyle = d; c.fillStyle = (cs.getPropertyValue(v) || "").trim() || d; c.fillRect(0, 0, 1, 1); const x = c.getImageData(0, 0, 1, 1).data; return [x[0] / 255, x[1] / 255, x[2] / 255]; };
    const light = document.documentElement.dataset.theme === "light";
    return this.cols = {a: rgb("--a", "#38b6ff"), warn: rgb("--warn", "#ffb020"), bad: rgb("--bad", "#ff3b3b"), dim: rgb("--dim", "#5a6270"), light};
  }
  kick(){ if(!this.raf && this.ok) this.raf = requestAnimationFrame(t => this.frame(t)); }
  frame(t){
    this.raf = 0;
    if(!this.ok || this.lost || document.hidden || !this.vis || !this.cv.isConnected) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dt = Math.min(.1, (t - (this.last || t)) / 1000);
    if(this.last && t - this.last < 30){ this.kick(); return; }   // ~30 fps is plenty
    this.last = t;
    const idle = !this.held && (!this.idleAt || t - this.idleAt > 2500);
    if(this.spin && !reduce && idle) this.yaw += dt * .25 * this.spin;
    this.ripT += dt; this.flash = Math.max(0, this.flash - dt * 2.5);
    for(let i = 0; i < 4; i++) this.hit[i] = Math.max(0, this.hit[i] - dt * 1.5);
    const an = this.st.ann || {}, flashing = Object.values(an).some(v => /flashing/.test(v || ""));
    this.draw(t / 1000);
    const busy = (this.spin && !reduce) || this.ripT < 1.2 || this.flash > 0 || this.hit.some(h => h > 0) || flashing || this.held || this.dirty;
    this.dirty = false;
    if(busy) this.kick();
  }
  draw(time){
    const gl = this.gl, cv = this.cv, dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(cv.clientWidth * dpr)), h = Math.max(1, Math.round(cv.clientHeight * dpr));
    if(cv.width !== w || cv.height !== h){ cv.width = w; cv.height = h; }
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const C = this.colors(), st = this.st, an = st.ann || {};
    // Shield shell size: ship extents plus margin, as an ellipsoid.
    const S = this.shell, R = Math.max(S[0], S[1], S[2]);
    const asp = w / h, fov = .62, dist = R / Math.sin(fov / 2) * (asp < 1 ? 1 / asp : 1) * 1.02 / this.zoom;
    const cp = Math.cos(this.pitch), eye = [this.ctr[0] + Math.sin(this.yaw) * cp * dist, this.ctr[1] + Math.sin(this.pitch) * dist, this.ctr[2] + Math.cos(this.yaw) * cp * dist];
    const VP = m4.mul(m4.persp(fov, asp, dist * .2, dist * 3), m4.look(eye, this.ctr, [0, 1, 0]));
    // Part colours from the warning panel.
    const pulse = .5 + .5 * Math.sin(time * 9);
    const PA = new Float32Array(32);
    const map = {pwr: "pwr", wpn: "wpn", thr: "thr", shld: "shld", cool: "cool", qdrv: "qdrv", radr: "radr"};
    for(const [k, i] of Object.entries(S3P)){
      if(!map[k]) continue;
      const s = an[map[k]] || "";
      let c = [0, 0, 0], a = 0;
      if(/major/.test(s)){ c = C.bad; a = /flashing/.test(s) ? .35 + .65 * pulse : .95; }
      else if(/minor/.test(s)){ c = C.warn; a = /flashing/.test(s) ? .3 + .6 * pulse : .85; }
      else if(s === "off"){ c = C.dim.map(v => v * .5); a = .8; }
      PA.set([c[0], c[1], c[2], a], i * 4);
    }
    const on = st.on === false ? 0 : 1;
    const health = st.health == null ? 1 : Math.max(0, Math.min(1, st.health));
    const base = C.light ? [.5, .53, .58] : [.34, .37, .42];
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
    // hull
    let P = this.ph; gl.useProgram(P.p);
    const attr = (pr, name, b, n) => { const l = pr.a(name); if(l < 0) return; gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 0, 0); return l; };
    const used = [attr(P, "aP", this.bp, 3), attr(P, "aN", this.bn, 3), attr(P, "aK", this.bk, 1)];
    gl.uniformMatrix4fv(P.u.uVP, false, VP); gl.uniform3fv(P.u.uEye, eye); gl.uniform3fv(P.u.uA, C.a); gl.uniform3fv(P.u.uBase, base); gl.uniform3fv(P.u.uTone, this.tones);
    gl.uniform4fv(P.u.uPart, PA); gl.uniform1f(P.u.uHealth, health); gl.uniform1f(P.u.uFlash, this.flash); gl.uniform1f(P.u.uT, time);
    gl.uniform1f(P.u.uLight, on ? 1 : .55); gl.uniform1f(P.u.uOn, on);
    gl.drawArrays(gl.TRIANGLES, 0, this.nTri);
    used.forEach(l => l != null && gl.disableVertexAttribArray(l));
    // edges
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    P = this.pl; gl.useProgram(P.p);
    const u2 = [attr(P, "aP", this.blp, 3), attr(P, "aK", this.blk, 1)];
    gl.uniformMatrix4fv(P.u.uVP, false, VP); gl.uniform3fv(P.u.uA, C.a); gl.uniform4fv(P.u.uPart, PA); gl.uniform1f(P.u.uOn, on);
    gl.drawArrays(gl.LINES, 0, this.nLine);
    u2.forEach(l => l != null && gl.disableVertexAttribArray(l));
    // shield shell
    const faces = st.faces && st.faces.length ? st.faces.map(f => Math.max(0, Math.min(1, f ?? 0))) : null;
    if(faces){
      const n = [1, 2, 4].includes(faces.length) ? faces.length : 1;
      gl.depthMask(false); gl.blendFunc(gl.ONE, gl.ONE);
      P = this.ps; gl.useProgram(P.p);
      const u3 = [attr(P, "aP", this.sph, 3)];
      const F = [0, 1, 2, 3].map(i => faces[i] ?? faces[0]);
      gl.uniformMatrix4fv(P.u.uVP, false, VP); gl.uniform3fv(P.u.uS, S); gl.uniform3fv(P.u.uC, this.ctr); gl.uniform3fv(P.u.uEye, eye);
      gl.uniform1fv(P.u.uF, F); gl.uniform1fv(P.u.uHit, this.hit); gl.uniform1i(P.u.uN, n);
      gl.uniform3fv(P.u.uA, C.a); gl.uniform3fv(P.u.uWarn, C.warn); gl.uniform3fv(P.u.uBad, C.bad); gl.uniform1f(P.u.uT, time);
      gl.uniform3fv(P.u.uRip, this.rip); gl.uniform1f(P.u.uRipT, Math.min(this.ripT, 5));
      // Far side first, then the near side fainter so the ship stays readable through it.
      gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); gl.uniform1f(P.u.uFront, 1); gl.drawArrays(gl.TRIANGLES, 0, this.sphN);
      gl.cullFace(gl.BACK); gl.uniform1f(P.u.uFront, this.big ? .22 : .55); gl.drawArrays(gl.TRIANGLES, 0, this.sphN);
      gl.disable(gl.CULL_FACE);
      u3.forEach(l => l != null && gl.disableVertexAttribArray(l));
      gl.depthMask(true);
    }
  }
}

/* ---------- wiring ---------- */
/* ---------- 2.3 top-down ship picture inside its shield ----------
   The ship panel shows the real ship from above. Its picture is a screenshot owned by Cloud Imperium, so it is
   never shipped with the app: the PC app downloads it from the Star Citizen Wiki into your data folder on first
   use, this page cuts the ship out of the background and sends the cut-out back to the PC to keep. Ships with no
   picture show the hand-made model from above instead. The shield is drawn the way the game shows it: blue
   turning red as it drops, shrinking and fading away until nothing is left at 0%. One bubble, or a part per
   side, as the ship really has (the number of sides comes from the game's live data). */
// Wiki pictures from above have the nose on the left, so they're turned a quarter clockwise. These ones differ.
// How far to turn a raw cut-out so the nose points up. Wiki "Above" pictures are nose-left (90 by default);
// a 3/4 picture (used only where no top view exists) is turned so its nose points up, which keeps the shield sides right.
const S3_PIC_TURN = {syulen: -90, apollo: -90, santok: -90, ironclad: 125};
const s3PicTurn = store.get("shipPicTurn", {});
const s3Pics = new Map();
// Ratings from the game files per ship class: [hull HP, armor HP, physical damage taken x, energy damage taken x,
// physical deflection, energy deflection, 1 = four-sided shield]. The game's live data has no armor value, only
// one overall hull health, so these are the ship's ratings, not what's left.
const S3_STATS = /*@STATS@*/{};
const s3Stats = cls => S3_STATS[cls] || S3_STATS[Object.keys(S3_STATS).find(k => k.toLowerCase() === (cls || "").toLowerCase())] || null;
const s3K = n => n >= 1e6 ? (n / 1e6).toFixed(1) + "M" : n >= 1e4 ? Math.round(n / 1e3) + "k" : n >= 1e3 ? (n / 1e3).toFixed(1) + "k" : String(Math.round(n));
function s3Cut(img){
  const big = Math.max(img.naturalWidth, img.naturalHeight), sc = Math.min(1, 1400 / big);
  const w = Math.round(img.naturalWidth * sc), h = Math.round(img.naturalHeight * sc);
  const cv = Object.assign(document.createElement("canvas"), {width: w, height: h}), cx = cv.getContext("2d", {willReadFrequently: true});
  cx.drawImage(img, 0, 0, w, h);
  const id = cx.getImageData(0, 0, w, h), px = id.data, N = w * h;
  const lum = new Float32Array(N); for(let i = 0; i < N; i++) lum[i] = .3 * px[i * 4] + .59 * px[i * 4 + 1] + .11 * px[i * 4 + 2];
  // The background is what touches the picture's edge: dark space (stars are skipped around) or a plain backdrop.
  const edge = []; for(let x = 0; x < w; x += 3) edge.push(x, (h - 1) * w + x); for(let y = 0; y < h; y += 3) edge.push(y * w, y * w + w - 1);
  const el = edge.map(i => lum[i]).sort((a, b) => a - b), med = el[el.length >> 1];
  const ec = [0, 1, 2].map(c => edge.map(i => px[i * 4 + c]).sort((a, b) => a - b)[edge.length >> 1]);
  const dark = med < 60, T = Math.min(60, Math.max(20, med + 16));
  const isBg = i => px[i * 4 + 3] < 40 || (dark ? lum[i] < T : Math.abs(px[i * 4] - ec[0]) + Math.abs(px[i * 4 + 1] - ec[1]) + Math.abs(px[i * 4 + 2] - ec[2]) < 60);
  const bg = new Uint8Array(N), q = new Int32Array(N); let qh = 0, qt = 0;
  for(const i of edge) if(!bg[i] && isBg(i)){ bg[i] = 1; q[qt++] = i; }
  for(let x = 0; x < w; x++) for(const i of [x, (h - 1) * w + x]) if(!bg[i] && isBg(i)){ bg[i] = 1; q[qt++] = i; }
  for(let y = 0; y < h; y++) for(const i of [y * w, y * w + w - 1]) if(!bg[i] && isBg(i)){ bg[i] = 1; q[qt++] = i; }
  while(qh < qt){ const i = q[qh++], x = i % w;
    for(const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if(j >= 0 && j < N && !bg[j] && isBg(j)){ bg[j] = 1; q[qt++] = j; } }
  // Peel off the dark glow and shadow hugging the outline (a few pixels deep, dark pixels only).
  for(let k = 0; k < 7; k++){ const peel = [];
    for(let i = w; i < N - w; i++){ if(bg[i] || lum[i] > T + 22) continue;
      if(bg[i - 1] || bg[i + 1] || bg[i - w] || bg[i + w]) peel.push(i); }
    if(!peel.length) break; for(const i of peel) bg[i] = 1; }
  // Keep the biggest piece (the ship); stars and specks go.
  const lab = new Int32Array(N); let best = 0, bestN = 0, n = 0;
  for(let s = 0; s < N; s++){ if(bg[s] || lab[s]) continue; n++; let c = 0; qh = qt = 0; q[qt++] = s; lab[s] = n;
    while(qh < qt){ const i = q[qh++], x = i % w; c++;
      for(const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if(j >= 0 && j < N && !bg[j] && !lab[j]){ lab[j] = n; q[qt++] = j; } }
    if(c > bestN){ bestN = c; best = n; } }
  let x0 = w, y0 = h, x1 = 0, y1 = 0;
  const a = new Uint8Array(N);
  for(let i = 0; i < N; i++) if(lab[i] === best){ a[i] = 255; const x = i % w, y = (i / w) | 0; if(x < x0) x0 = x; if(x > x1) x1 = x; if(y < y0) y0 = y; if(y > y1) y1 = y; }
  for(let i = 0; i < N; i++){ // soft 1 px edge
    if(!a[i]) { px[i * 4 + 3] = 0; continue; }
    const x = i % w, nb = (x > 0 && !a[i - 1]) + (x < w - 1 && !a[i + 1]) + (i >= w && !a[i - w]) + (i + w < N && !a[i + w]);
    px[i * 4 + 3] = nb ? 150 : 255; }
  cx.putImageData(id, 0, 0);
  const out = Object.assign(document.createElement("canvas"), {width: x1 - x0 + 1, height: y1 - y0 + 1});
  out.getContext("2d").drawImage(cv, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
  return out;
}
const s3Turn = (src, deg) => {
  deg = ((deg % 360) + 360) % 360; if(!deg) return src;
  const r = deg * Math.PI / 180, cs = Math.abs(Math.cos(r)), sn = Math.abs(Math.sin(r));
  const o = Object.assign(document.createElement("canvas"), {width: Math.round(src.width * cs + src.height * sn), height: Math.round(src.width * sn + src.height * cs)});
  const c = o.getContext("2d", {willReadFrequently: true}); c.translate(o.width / 2, o.height / 2); c.rotate(r); c.drawImage(src, -src.width / 2, -src.height / 2);
  if(deg % 90 === 0) return o;
  // any other angle leaves empty corners: crop back to the ship
  const d = c.getImageData(0, 0, o.width, o.height).data; let x0 = o.width, y0 = o.height, x1 = 0, y1 = 0;
  for(let y = 0; y < o.height; y++) for(let x = 0; x < o.width; x++) if(d[(y * o.width + x) * 4 + 3] > 40){ if(x < x0) x0 = x; if(x > x1) x1 = x; if(y < y0) y0 = y; if(y > y1) y1 = y; }
  if(x1 <= x0) return o;
  const t = Object.assign(document.createElement("canvas"), {width: x1 - x0 + 1, height: y1 - y0 + 1});
  t.getContext("2d").drawImage(o, x0, y0, t.width, t.height, 0, 0, t.width, t.height); return t;
};
// The ship's cut-out from above, nose up. Resolves to null when there's no picture (no PC link, or the wiki has none).
function s3Pic(key, name){
  if(!key || S3_TYPES[key]) return Promise.resolve(null);
  if(s3Pics.has(key)) return s3Pics.get(key);
  const pr = (async () => {
    const pin = encodeURIComponent(store.get("pin", ""));
    const r = await fetch(`/api/shippic?key=${key}&name=${encodeURIComponent(name || "")}&pin=${pin}`).catch(() => null);
    if(!r || !r.ok) return null;
    const blob = await r.blob(), url = URL.createObjectURL(blob);
    const img = await new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = url; });
    URL.revokeObjectURL(url);
    if(!img) return null;
    if(r.headers.get("X-Cutout") === "1"){ const c = Object.assign(document.createElement("canvas"), {width: img.naturalWidth, height: img.naturalHeight}); c.getContext("2d").drawImage(img, 0, 0); return c; }
    const top = (r.headers.get("X-View") || "top") === "top";   // other views (3/4, side) are shown as they are
    const cut = s3Turn(s3Cut(img), S3_PIC_TURN[key] ?? (top ? 90 : 0));
    cut.toBlob(b => b && fetch(`/api/shippic?key=${key}&pin=${pin}`, {method: "POST", body: b}).catch(() => {}), "image/png");
    return cut;
  })().catch(() => null);
  s3Pics.set(key, pr);
  pr.then(c => { if(!c) setTimeout(() => s3Pics.delete(key), 60000); });   // try again later (PC app may come up)
  return pr;
}
// Fallback when there's no picture at all: a plain flat outline of the ship from above
// (the model's silhouette, filled flat with a light edge; the 3D model itself isn't shown).
const s3Snaps = {};
function s3Snap(type){
  if(s3Snaps[type] !== undefined) return s3Snaps[type];
  const host = document.createElement("div"); host.style.cssText = "position:fixed;left:-2000px;top:0;width:700px;height:700px";
  document.body.appendChild(host);
  let out = null;
  try{
    const v = new ShipView(host, {spin: 0, zoom: 1.1});
    if(v.ok){ v.vis = false; v.setType(type); v.yaw = Math.PI; v.pitch = 1.5; v.draw(0);
      const c = Object.assign(document.createElement("canvas"), {width: v.cv.width, height: v.cv.height}), x = c.getContext("2d", {willReadFrequently: true});
      x.drawImage(v.cv, 0, 0);
      const d = x.getImageData(0, 0, c.width, c.height).data; let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
      for(let y = 0; y < c.height; y++) for(let i = 0; i < c.width; i++) if(d[(y * c.width + i) * 4 + 3] > 20){ if(i < x0) x0 = i; if(i > x1) x1 = i; if(y < y0) y0 = y; if(y > y1) y1 = y; }
      if(x1 > x0){
        const R = Math.max(2, Math.round(Math.max(x1 - x0, y1 - y0) / 80)), w = x1 - x0 + 2 * R + 1, h = y1 - y0 + 2 * R + 1; out = Object.assign(document.createElement("canvas"), {width: w, height: h});
        const o = out.getContext("2d"), im = o.createImageData(w, h), q = im.data;
        const inn = (i, y) => { i += x0 - R; y += y0 - R; return i >= 0 && y >= 0 && i < c.width && y < c.height && d[(y * c.width + i) * 4 + 3] > 20; };
        for(let y = 0; y < h; y++) for(let i = 0; i < w; i++){
          if(!inn(i, y)) continue;
          let edge = false;
          for(let k = -R; k <= R && !edge; k += R) for(let m = -R; m <= R; m += R) if(!inn(i + k, y + m)){ edge = true; break; }
          const j = (y * w + i) * 4;
          if(edge){ q[j] = 170; q[j + 1] = 190; q[j + 2] = 210; q[j + 3] = 235; } else { q[j] = 46; q[j + 1] = 54; q[j + 2] = 64; q[j + 3] = 230; }
        }
        o.putImageData(im, 0, 0);
      }
      v.gl.getExtension("WEBGL_lose_context")?.loseContext(); }
  }catch(e){ console.warn("ship model snapshot:", e); }
  host.remove();
  return s3Snaps[type] = out;
}
class ShipTop {
  constructor(host, o = {}){
    this.host = host; this.small = !!o.small; this.ok = true;
    this.cv = document.createElement("canvas"); this.cv.className = "s3cv s3top"; host.appendChild(this.cv);
    this.x = this.cv.getContext("2d");
    this.st = {faces: null, level: null, health: null, ann: {}, on: true};
    this.hit = [0, 0, 0, 0]; this.whole = 0; this.hull = 0; this.ring = 9; this.ringAt = 0;
    this.shown = [null, null, null, null]; this.img = null; this.key = null; this.type = null;
    this.vis = true;
    if("IntersectionObserver" in window) new IntersectionObserver(es => { this.vis = es.some(e => e.isIntersecting); if(this.vis) this.kick(); }).observe(host);
    if("ResizeObserver" in window) new ResizeObserver(() => this.kick()).observe(host);
    this.cv.addEventListener("click", () => this.onTap?.());
    this.kick();
  }
  setType(t, name){
    const key = t + "|" + (name || "");
    if(key === this.key) return;
    this.key = key; this.type = t; this.img = null; this.isPic = false;
    const model = () => { if(this.type === t && !this.isPic){ this.img = s3Snap(t); this.kick(); } };
    model();
    s3Pic(t, name).then(c => { if(this.type !== t || !c) return; this.img = s3Turn(c, s3PicTurn[t] || 0); this.isPic = true; this.kick(); });
  }
  turn(){ this.img = this.img && s3Turn(this.img, 90); this.kick(); }
  update(s){
    const p = this.st;
    const n = s.faces?.length || 0;
    if(n && p.faces?.length === n) s.faces.forEach((f, i) => { if((p.faces[i] ?? f) - f > .015){ if(n === 1) this.whole = 1; else this.hit[i] = 1; } });
    if(s.health != null && p.health != null && s.health < p.health - .002){ this.hull = 1; if(!n || s.faces.every(f => f < .02)) this.whole = Math.max(this.whole, .6); }
    if(this.whole === 1){ this.ring = 0; }
    this.st = s; this.kick();
  }
  kick(){ if(!this.raf) this.raf = requestAnimationFrame(t => this.frame(t)); }
  frame(t){
    this.raf = 0;
    if(document.hidden || !this.vis || !this.cv.isConnected) return;
    if(this.last && t - this.last < 40){ this.kick(); return; }
    const dt = Math.min(.1, (t - (this.last || t)) / 1000); this.last = t;
    for(let i = 0; i < 4; i++) this.hit[i] = Math.max(0, this.hit[i] - dt * 1.4);
    this.whole = Math.max(0, this.whole - dt * 1.4); this.hull = Math.max(0, this.hull - dt * 2); this.ring += dt;
    const moving = this.draw(t / 1000, dt);
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if(moving || this.hit.some(h => h > 0) || this.whole > 0 || this.hull > 0 || (!reduce && !this.small)) this.kick();
  }
  // Level -> colour: blue when full, through violet to red as it drops (as the game's shield display does).
  static col(l){ const a = [70, 180, 255], b = [255, 50, 60], k = Math.pow(1 - l, 1.3); return a.map((v, i) => Math.round(v + (b[i] - v) * k)); }
  hexTex(rw, rh){
    const k = rw + "x" + rh;
    if(this.hexK === k) return this.hexC;
    const c = Object.assign(document.createElement("canvas"), {width: Math.ceil(rw * 2), height: Math.ceil(rh * 2)}), x = c.getContext("2d");
    const s = Math.max(9, Math.min(rw, rh) / 7), hw = s * Math.sqrt(3) / 2;
    x.strokeStyle = "#fff"; x.lineWidth = Math.max(1, s / 14); x.beginPath();
    for(let row = -1, y = 0; y < c.height + s * 2; row++, y = row * s * 1.5) for(let col = -1; col * hw * 2 < c.width + hw * 2; col++){
      const cx = col * hw * 2 + (row & 1 ? hw : 0), cy = y;
      for(let j = 0; j < 6; j++){ const a = Math.PI / 3 * j + Math.PI / 6, X = cx + Math.cos(a) * s, Y = cy + Math.sin(a) * s; j ? x.lineTo(X, Y) : x.moveTo(X, Y); } x.closePath(); }
    x.stroke();
    // brighter towards the edge, like looking through the side of a bubble
    x.globalCompositeOperation = "destination-in"; x.save(); x.translate(rw, rh); x.scale(1, rh / rw);
    const g = x.createRadialGradient(0, 0, 0, 0, 0, rw); g.addColorStop(0, "rgba(255,255,255,.04)"); g.addColorStop(.55, "rgba(255,255,255,.18)"); g.addColorStop(.9, "rgba(255,255,255,.75)"); g.addColorStop(1, "rgba(255,255,255,.95)");
    x.fillStyle = g; x.beginPath(); x.arc(0, 0, rw, 0, Math.PI * 2); x.fill(); x.restore();
    this.hexK = k; return this.hexC = c;
  }
  draw(time, dt){
    const cv = this.cv, dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = Math.max(1, Math.round(cv.clientWidth * dpr)), H = Math.max(1, Math.round(cv.clientHeight * dpr));
    if(cv.width !== W || cv.height !== H){ cv.width = W; cv.height = H; }
    const x = this.x; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H);
    const st = this.st, img = this.img, on = st.on !== false;
    const faces = st.faces?.length ? st.faces.map(f => Math.max(0, Math.min(1, f ?? 0))) : st.level != null ? [Math.max(0, Math.min(1, st.level))] : null;
    const n = faces ? ([1, 2, 4].includes(faces.length) ? faces.length : 1) : 0;
    // ease the drawn level towards the real one so drops read as the shield shrinking
    let moving = false;
    const lv = faces ? faces.slice(0, n).map((f, i) => { const s = this.shown[i] ?? f; const v = s + (f - s) * Math.min(1, dt * 5); if(Math.abs(v - f) > .002) moving = true; return this.shown[i] = v; }) : [];
    const lab = this.small ? 0 : 30 * dpr;
    const cx = W / 2, cy = H / 2 + (n === 1 && lab ? -lab * .35 : 0);
    const maxRx = W / 2 - (n > 1 ? lab * 1.6 : lab * .4) - 4 * dpr, maxRy = H / 2 - (n === 1 ? lab * 1.1 : lab) - 4 * dpr;
    // ship size so its full shield has plenty of room around it
    if(maxRx < 12 || maxRy < 12) return false;
    const iw = img?.width || 1, ih = img?.height || 2;
    const sc = img ? Math.min(maxRy / (ih / 2 * 1.45), maxRx / Math.max(iw / 2 * 1.45, ih / 2 * 1.45 * .72)) : 1;
    const sw = iw * sc, sh = ih * sc;
    const RY = sh / 2 * 1.45, RX = Math.max(sw / 2 * 1.45, RY * .72);
    // the shield at 0% would sit on the ship's outline
    const minX = sw / 2 * 1.05, minY = sh / 2 * 1.04;
    const T = n === 4 ? [[0, 0], [180, 1], [270, 2], [90, 3]] : n === 2 ? [[0, 0], [180, 1]] : [[0, 0]];   // [screen angle, face index]
    const span = n === 4 ? 90 : n === 2 ? 180 : 360, gap = n > 1 ? 2.5 : 0;
    const tex = this.hexTex(RX, RY);
    const sector = (a0, a1, rx, ry) => { x.beginPath(); if(span < 360) x.moveTo(cx, cy); x.ellipse(cx, cy, rx, ry, 0, (a0 - 90) * Math.PI / 180, (a1 - 90) * Math.PI / 180); x.closePath(); };
    const shield = () => { if(!n) return; for(const [ang, i] of T){
      const v = lv[i], h = n === 1 ? this.whole : this.hit[i];
      if(v <= .005 && h <= 0) continue;
      const c = ShipTop.col(v), rgb = c.join(","), k = on ? 1 : .45;
      const rx = minX + (RX - minX) * Math.sqrt(v), ry = minY + (RY - minY) * Math.sqrt(v);
      const flick = v < .25 ? .75 + .25 * Math.sin(time * 23 + i * 2) * Math.sin(time * 7.3) : 1;
      const al = Math.min(1, (.2 + .8 * Math.pow(v, .8)) * flick * k);
      const a0 = ang - span / 2 + gap, a1 = ang + span / 2 - gap;
      x.save(); sector(a0, a1, rx, ry); x.clip();
      // inner glow
      x.save(); x.translate(cx, cy); x.scale(1, ry / rx);
      const g = x.createRadialGradient(0, 0, rx * .45, 0, 0, rx); g.addColorStop(0, `rgba(${rgb},0)`); g.addColorStop(.75, `rgba(${rgb},${.1 * al})`); g.addColorStop(1, `rgba(${rgb},${.42 * al + .4 * h})`);
      x.fillStyle = g; x.fillRect(-rx, -rx, rx * 2, rx * 2); x.restore();
      // hex energy pattern, tinted
      x.globalAlpha = Math.min(1, al * (.55 + .12 * Math.sin(time * 1.7 + i)) + h * .8);
      x.drawImage(tex, cx - rx, cy - ry, rx * 2, ry * 2);
      x.globalCompositeOperation = "source-atop"; x.globalAlpha = 1; x.fillStyle = h > .05 ? `rgb(${c.map(u => Math.round(u + (255 - u) * h * .7)).join(",")})` : `rgb(${rgb})`;
      x.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);
      x.restore();
      // rim
      x.save(); x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, (a0 - 90) * Math.PI / 180, (a1 - 90) * Math.PI / 180);
      x.strokeStyle = `rgba(${h > .05 ? "255,255,255" : rgb},${Math.min(1, al + h)})`; x.lineWidth = (1 + 3 * v + 3 * h) * dpr * (this.small ? .6 : 1);
      x.shadowColor = `rgba(${rgb},${al})`; x.shadowBlur = (6 + 14 * v + 20 * h) * dpr * (this.small ? .5 : 1); x.stroke(); x.restore();
      // a hit on a side: rings spreading from where it struck
      if(h > 0 && n > 1){ const r = (1 - h), px = cx + Math.sin(ang * Math.PI / 180) * rx, py = cy - Math.cos(ang * Math.PI / 180) * ry;
        x.save(); sector(a0, a1, rx * 1.02, ry * 1.02); x.clip();
        for(let j = 0; j < 3; j++){ const rr = (r + j * .12) * Math.min(rx, ry) * .9; if(rr <= 0) continue;
          x.beginPath(); x.arc(px, py, rr, 0, Math.PI * 2); x.strokeStyle = `rgba(255,255,255,${h * (1 - j * .3) * .8})`; x.lineWidth = 2.5 * dpr; x.stroke(); }
        x.restore(); }
    }
    // a hit on a one-bubble ship: the whole bubble flashes and a ring runs out from the middle (no side is known)
    if(n === 1 && this.whole > 0 && lv[0] > .005){ const v = lv[0], rx = minX + (RX - minX) * Math.sqrt(v), ry = minY + (RY - minY) * Math.sqrt(v), k = Math.min(1, this.ring / .7);
      x.save(); x.beginPath(); x.ellipse(cx, cy, rx * (.55 + .45 * k), ry * (.55 + .45 * k), 0, 0, Math.PI * 2); x.strokeStyle = `rgba(255,255,255,${this.whole * .7})`; x.lineWidth = 3 * dpr; x.shadowColor = "#fff"; x.shadowBlur = 16 * dpr; x.stroke(); x.restore(); }
    };
    // shield first, the ship on top
    x.globalAlpha = 1; shield();
    if(img){
      x.save(); x.globalAlpha = on ? 1 : .6;
      if(this.hull > 0){ x.shadowColor = `rgba(255,60,60,${this.hull})`; x.shadowBlur = 30 * dpr * this.hull; }
      x.drawImage(img, cx - sw / 2, cy - sh / 2, sw, sh); x.restore();
      if(this.hull > 0){ x.save(); x.globalAlpha = this.hull * .35; x.globalCompositeOperation = "source-atop"; x.fillStyle = "#ff3030"; x.fillRect(cx - sw / 2, cy - sh / 2, sw, sh); x.restore(); }
    }
    // labels: the level of each side next to it, or the one bubble's level under it
    if(lab && n){
      x.save(); x.font = `700 ${Math.round(17 * dpr)}px Inter, system-ui, sans-serif`; x.textAlign = "center"; x.textBaseline = "middle";
      for(const [ang, i] of T){ const v = faces[i], c = ShipTop.col(v);
        const rx = Math.max(minX + (RX - minX), RX), ry = RY, d = 18 * dpr;
        let px = cx + Math.sin(ang * Math.PI / 180) * (rx + d * 1.6), py = cy - Math.cos(ang * Math.PI / 180) * (ry + d);
        if(n === 1){ px = cx; py = cy + RY + d * 1.1; }
        x.fillStyle = v <= .005 ? "rgba(255,80,80,.9)" : `rgb(${c.join(",")})`;
        x.fillText(v <= .005 ? (n === 1 ? "SHIELD DOWN" : "DOWN") : (n === 1 ? "SHIELD " : "") + Math.round(v * 100) + "%", px, py); }
      x.restore();
    }
    return moving;
  }
}

// Per-ship override of the stand-in model, keyed by class name. "auto" = guess from the name.
const S3_ALL = {...S3_SHIPS, ...S3_TYPES};
const s3Over = store.get("ship3dType", {});
let s3On = store.get("ship3d", true), s3Rail = null, s3Big = null, s3Main = null, s3Cls = "", s3Log = [];
const S3_SYS = [["thr", "Thrusters"], ["wpn", "Weapons"], ["shld", "Shields"], ["pwr", "Power"], ["cool", "Coolers"], ["qdrv", "Quantum drive"], ["radr", "Radar"]];
const s3Type = () => { const v = tv("vehicle.state"); const o = s3Over[s3Cls]; return o && S3_ALL[o] ? o : s3TypeFor(s3Cls, v?.type); };

function s3Setup(){
  const bub = $(".rail .bub");
  if(s3On && !s3Rail && bub){
    const host = document.createElement("div"); host.className = "s3h"; bub.insertBefore(host, $(".core", bub));
    s3Rail = new ShipTop(host, {small: true});
    if(!s3Rail.ok){ host.remove(); s3Rail = null; }
  }
  if(!s3On && s3Rail){ s3Rail.host.remove(); s3Rail = null; }
  // The big view on the right of the Flight screen. While it's on screen the rail's small bubble steps aside.
  const st = $("#s3pStage");
  if(s3On && !s3Main && st){
    s3Main = new ShipTop(st);
    { s3Main.onTap = () => s3Open();
      if("IntersectionObserver" in window) new IntersectionObserver(es => root.classList.toggle("s3vis", !!s3Main && es.some(e => e.isIntersecting))).observe(st); }
  }
  if(!s3On && s3Main){ s3Main.cv.remove(); s3Main = null; root.classList.remove("s3vis"); }
  root.classList.toggle("s3en", !!s3Main);
  bub?.classList.toggle("s3d", !!s3Rail && !!tv("vehicle.state"));
  $("#s3Toggle") && ($("#s3Toggle").checked = s3On);
}
function s3Open(){
  if(!s3Big){
    s3Big = new ShipTop($("#s3Stage"));
  }
  $("#s3").classList.add("on");
  s3Paint(); s3Big.kick?.();
}
const s3Fmt = s => /major/.test(s) ? ["bad", "Fault"] : /minor/.test(s) ? ["warn", "Warning"] : s === "off" ? ["off", "Off"] : s ? ["ok", "OK"] : ["", "—"];
function s3Paint(){
  if(!$("#s3").classList.contains("on")) return;
  const v = tv("vehicle.state"), an = v?.annunciators || {}, sh = v?.shields;
  $("#s3Name").textContent = v ? v.name || v.class_name : "No ship";
  $("#s3Hull").textContent = v?.health != null ? pct(v.health) : "—";
  $("#s3Hull").className = "num " + (v?.health == null ? "" : v.health <= .25 ? "bad" : v.health <= .5 ? "warn" : "");
  const r = s3Stats(v?.class_name), f = x => x == null ? "—" : Math.round(x).toLocaleString();
  $("#s3Arm").innerHTML = r ? [
      ["Hull now", v?.health != null && r[0] ? `${f(v.health * r[0])} of ${f(r[0])} HP` : f(r[0]) + " HP"],
      ["Armor rating", f(r[1]) + " HP"],
      ["Damage through armor", `physical ×${r[2] ?? "—"} · energy ×${r[3] ?? "—"}`],
      ["Deflects shots under", `physical ${f(r[4])} · energy ${f(r[5])}`],
      ["Shield", r[6] ? "four sides" : "one bubble"]].map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join("")
    : `<div><span>${v ? "No ratings for this ship" : "No ship"}</span></div>`;
  const fl = sh?.faces || [], names = fl.length === 4 ? ["Front", "Back", "Left", "Right"] : fl.length === 2 ? ["Front", "Back"] : ["Bubble"];
  $("#s3Faces").innerHTML = fl.length ? fl.map((f, i) => `<div class="${f <= .25 ? "bad" : f <= .5 ? "warn" : ""}"><span class="lab">${names[i] || i + 1}</span><b class="num">${Math.round(f * 100)}</b></div>`).join("")
    : `<div><span class="lab">${v ? "No shields" : "No data"}</span><b class="num">—</b></div>`;
  $("#s3Sys").innerHTML = S3_SYS.map(([k, l]) => { const [c, t] = s3Fmt(an[k] || ""); return `<div class="${c}"><i></i><span>${l}</span><b>${t}</b></div>`; }).join("");
  $("#s3Log").innerHTML = s3Log.length ? s3Log.map(h => `<div><span class="num">${h.t}</span>${esc(h.txt)}</div>`).join("") : `<div class="none">No hits yet</div>`;
  const sel = $("#s3Type"); if(sel && document.activeElement !== sel) sel.value = s3Over[s3Cls] || "auto";
  $("#s3Auto").textContent = "Auto: " + S3_ALL[s3TypeFor(s3Cls, v?.type)].label;
}
let s3Prev = null;
// The Flight screen's ship panel: name, hull and shield faces under the model, and the last hit.
function s3PaintMain(v){
  if(!s3Main) return;
  const sh = v?.shields, fl = sh?.faces || [], names = fl.length === 4 ? ["Front", "Back", "Left", "Right"] : fl.length === 2 ? ["Front", "Back"] : ["Shield"];
  const cls = f => f == null ? "" : f <= .25 ? "bad" : f <= .5 ? "warn" : "";
  $("#s3pName").textContent = v ? v.name || v.class_name : "no data";
  const cells = [["Hull", v?.health, true], ...(fl.length ? fl.map((f, i) => [names[i], f]) : [["Shield", sh?.level]])];
  const r = s3Stats(v?.class_name);
  $("#s3pK").innerHTML = cells.map(([l, f, hull]) => `<div class="${hull ? cls(f) + " hull" : ""}"><span class="lab">${l}</span><b class="num"${!hull && f != null ? ` style="color:rgb(${ShipTop.col(Math.max(0, Math.min(1, f))).join(",")})"` : ""}>${f == null ? "—" : Math.round(f * 100) + (hull ? "%" : "")}</b></div>`).join("")
    + (r && r[1] ? `<div class="arm" title="The ship's armor rating from the game files. The game doesn't send how much armor is left."><span class="lab">Armor</span><b class="num">${s3K(r[1])}</b><small>rating</small></div>` : "");
  const h = s3Log[0];
  $("#s3pLog").innerHTML = h ? `<span class="num">${h.t}</span>${esc(h.txt)}` : `<span class="none">${v ? "No hits yet" : "Board a ship to see it here"}</span>`;
}
function s3Live(){
  const v = tv("vehicle.state");
  const cls = v?.class_name || "";
  if(cls !== s3Cls){ s3Cls = cls; s3Log = []; s3Prev = null; }
  const s = v ? {faces: v.shields?.faces?.length ? v.shields.faces.slice() : null, level: v.shields?.level ?? null, health: v.health ?? null,
    ann: v.annunciators || {}, on: !(v.power && v.power.power_plant === false)} : {faces: null, health: null, ann: {}, on: true};
  // hit log: which face dropped, or hull with no shield left
  if(s3Prev && v){
    const fl = s.faces, pf = s3Prev.faces, names = fl?.length === 4 ? ["front", "back", "left", "right"] : fl?.length === 2 ? ["front", "back"] : ["bubble"];
    const now = new Date(), tm = now.toTimeString().slice(0, 8);
    if(fl && pf && fl.length === pf.length){
      fl.forEach((f, i) => { const d = pf[i] - f; if(d > .03){ const last = s3Log[0];
        if(last && last.k === "s" + i && Date.now() - last.at < 1500){ last.d += d; last.txt = `Shield ${names[i]} −${Math.round(last.d * 100)}%`; }
        else s3Log.unshift({k: "s" + i, at: Date.now(), d, t: tm, txt: `Shield ${names[i]} −${Math.round(d * 100)}%`}); } });
    }
    if(s.health != null && s3Prev.health != null && s3Prev.health - s.health > .004){ const d = s3Prev.health - s.health, last = s3Log[0];
      if(last && last.k === "h" && Date.now() - last.at < 1500){ last.d += d; last.txt = `Hull −${(last.d * 100).toFixed(1)}%`; }
      else s3Log.unshift({k: "h", at: Date.now(), d, t: tm, txt: `Hull −${(d * 100).toFixed(1)}%`}); }
    s3Log.length = Math.min(s3Log.length, 8);
  }
  s3Prev = s;
  $(".rail .bub")?.classList.toggle("s3d", !!s3Rail && !!v);
  const t = s3Type();
  for(const view of [s3Rail, s3Big, s3Main]) if(view?.ok){ view.setType(t, v?.name || ""); view.update(s); }
  s3Paint(); s3PaintMain(v);
}
if($("#s3")){
  s3Setup();
  $(".rail .bub")?.addEventListener("click", e => { if(e.currentTarget.classList.contains("s3d")) s3Open(); });
  const opts = o => Object.entries(o).map(([k, t]) => `<option value="${k}">${t.label}</option>`).join("");
  $("#s3Type").innerHTML = `<option value="auto">Auto</option><optgroup label="Ships">${opts(S3_SHIPS)}</optgroup><optgroup label="Generic by type">${opts(S3_TYPES)}</optgroup>`;
  $("#s3Type").addEventListener("change", e => {
    if(!s3Cls){ toast("Board a ship first: the model is saved per ship."); e.target.value = "auto"; return; }
    if(e.target.value === "auto") delete s3Over[s3Cls]; else s3Over[s3Cls] = e.target.value;
    store.set("ship3dType", s3Over); s3Live(); });
  $("#s3Toggle")?.addEventListener("change", e => { s3On = e.target.checked; store.set("ship3d", s3On); s3Setup(); s3Live(); });
  // The picture sits nose-up; if one comes out turned, a tap fixes it for good (kept on this device, per ship).
  $("#s3Turn")?.addEventListener("click", () => { const t = s3Type(); if(!s3Main?.isPic && !s3Big?.isPic) return toast("This ship has no picture: it shows a plain outline.");
    s3PicTurn[t] = ((s3PicTurn[t] || 0) + 90) % 360; store.set("shipPicTurn", s3PicTurn); for(const view of [s3Rail, s3Big, s3Main]) view?.isPic && view.turn(); });
  $("#s3Refetch")?.addEventListener("click", async () => { const t = s3Type(), pin = encodeURIComponent(store.get("pin", ""));
    await fetch(`/api/shippic?key=${t}&forget=1&pin=${pin}`).catch(() => {}); s3Pics.delete(t);
    for(const view of [s3Rail, s3Big, s3Main]) if(view) view.key = null; s3Live(); toast("Getting the picture again"); });
}

