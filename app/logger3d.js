/* The Simmmer logger as a small 3D model. Plain WebGL, no library, no model file.
 * Drawn from the team's Phase 1 sketch (phase-1/mockups/logger_sketch.png). Not to scale.
 *
 *   const L = Logger3D(canvas, { onFail, onDraw, drag: true, sway: true });
 *   L.set({ explode, open, xray, heat: 0..1, led: true, turn, tilt: degrees, zoom: 0.3..4, look: 'ball' });
 *   L.project('ball')  -> { x, y } in CSS pixels from the canvas's top left corner
 *   L.destroy();
 */
(function () {
  'use strict';
  const { PI, sin, cos, sqrt, min, max, abs, hypot } = Math;
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => min(b, max(a, v));

  /* ---- matrices, column major ---- */
  const mul = (a, b) => {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++)
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return o;
  };
  const move = (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
  const rotX = a => new Float32Array([1, 0, 0, 0, 0, cos(a), sin(a), 0, 0, -sin(a), cos(a), 0, 0, 0, 0, 1]);
  const rotY = a => new Float32Array([cos(a), 0, -sin(a), 0, 0, 1, 0, 0, sin(a), 0, cos(a), 0, 0, 0, 0, 1]);
  const rotZ = a => new Float32Array([cos(a), sin(a), 0, 0, -sin(a), cos(a), 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  const point = (m, p) => [0, 1, 2, 3].map(r => m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r]);
  const persp = (f, asp, n, r) => new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (r + n) / (n - r), -1, 0, 0, 2 * r * n / (n - r), 0]);

  /* ---- shapes: a profile [[distance, height], ...] carried around an outline ---- */
  function surface(profile, outline, n, axis) {
    const v = [], seg = [];
    for (let i = 0; i + 1 < profile.length; i++) {
      const dx = profile[i + 1][0] - profile[i][0], dy = profile[i + 1][1] - profile[i][1], l = hypot(dx, dy) || 1;
      seg.push([dy / l, -dx / l]);
    }
    const near = (a, b) => a && b && a[0] * b[0] + a[1] * b[1] > 0.7;      // smooth shallow corners, keep sharp ones
    const nrm = (i, j) => { const a = seg[i], b = seg[j]; if (!near(a, b)) return a; const s = [a[0] + b[0], a[1] + b[1]], l = hypot(s[0], s[1]); return [s[0] / l, s[1] / l]; };
    const put = (k, p, m) => {
      const o = outline(k % n, p[0]), nx = o[2] * m[0], ny = o[3] * m[0];
      if (axis === 'y') v.push(o[0], p[1], -o[1], nx, m[1], -ny); else v.push(o[0], o[1], p[1], nx, ny, m[1]);
    };
    for (let i = 0; i < seg.length; i++) {
      const a = profile[i], b = profile[i + 1], na = nrm(i, i - 1), nb = nrm(i, i + 1);
      for (let k = 0; k < n; k++) { put(k, a, na); put(k + 1, a, na); put(k + 1, b, nb); put(k, a, na); put(k + 1, b, nb); put(k, b, nb); }
    }
    return v;
  }
  const round = (k, d) => [d * cos(k), d * sin(k), cos(k), sin(k)];
  const lathe = (profile, n = 40) => surface(profile, (k, d) => round(k / n * 2 * PI, d), n, 'y');
  const ballShape = (r, n = 48) => lathe(Array.from({ length: 29 }, (_, i) => [r * sin(i / 28 * PI), -r * cos(i / 28 * PI)]), n);
  const rod = (r, y0, y1, n = 20) => { const b = min(r * .35, .12); return lathe([[0, y0], [r - b, y0], [r, y0 + b], [r, y1 - b], [r - b, y1], [0, y1]], n); };
  // Rounded rectangle in x and y; profile distance is how far in from the edge (negative) and height is z.
  function slab(w, h, r, profile, q = 7) {
    const n = 4 * q;
    const out = surface(profile, (k, d) => {
      const c = k / q | 0, a = c * PI / 2 + (k % q) / (q - 1) * PI / 2, R = max(r + d, 0.001), e = min(0, r + d);
      const sx = c === 0 || c === 3 ? 1 : -1, sy = c < 2 ? 1 : -1;
      return [sx * (w / 2 - r + e) + R * cos(a), sy * (h / 2 - r + e) + R * sin(a), cos(a), sin(a)];
    }, n, 'z');
    const cap = (p, dir) => {
      const X = w / 2 + p[0], Y = h / 2 + p[0], R = max(r + p[0], 0), P = [];
      for (let k = 0; k < n; k++) {
        const c = k / q | 0, a = c * PI / 2 + (k % q) / (q - 1) * PI / 2;
        P.push([(c === 0 || c === 3 ? 1 : -1) * (X - R) + R * cos(a), (c < 2 ? 1 : -1) * (Y - R) + R * sin(a)]);
      }
      for (let k = 0; k < n; k++) {
        const a = P[dir > 0 ? k : (k + 1) % n], b = P[dir > 0 ? (k + 1) % n : k];
        out.push(0, 0, p[1], 0, 0, dir, a[0], a[1], p[1], 0, 0, dir, b[0], b[1], p[1], 0, 0, dir);
      }
    };
    cap(profile[0], -1); cap(profile[profile.length - 1], 1);
    return out;
  }
  const brick = (w, h, d, r = .12, b = .05) => slab(w, h, r, [[-b, -d / 2], [0, -d / 2 + b], [0, d / 2 - b], [-b, d / 2]], 4);
  function tube(pts, r, n = 8) {
    const v = [], ring = pts.map((p, i) => {
      const a = pts[max(0, i - 1)], b = pts[min(pts.length - 1, i + 1)];
      let t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const l = hypot(...t) || 1; t = t.map(x => x / l);
      const u0 = abs(t[2]) < .9 ? [0, 0, 1] : [1, 0, 0];
      let u = [t[1] * u0[2] - t[2] * u0[1], t[2] * u0[0] - t[0] * u0[2], t[0] * u0[1] - t[1] * u0[0]]; const m = hypot(...u); u = u.map(x => x / m);
      const w = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]];
      return Array.from({ length: n + 1 }, (_, k) => { const c = cos(k / n * 2 * PI), s = sin(k / n * 2 * PI), N = [0, 1, 2].map(j => u[j] * c + w[j] * s); return [p[0] + N[0] * r, p[1] + N[1] * r, p[2] + N[2] * r, ...N]; });
    });
    for (let i = 0; i + 1 < ring.length; i++) for (let k = 0; k < n; k++)
      v.push(...ring[i][k], ...ring[i][k + 1], ...ring[i + 1][k + 1], ...ring[i][k], ...ring[i + 1][k + 1], ...ring[i + 1][k]);
    return v;
  }
  const curve = (a, b, c, d, n = 22) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, s = 1 - t; return [0, 1, 2].map(j => s * s * s * a[j] + 3 * s * s * t * b[j] + 3 * s * t * t * c[j] + t * t * t * d[j]); });

  /* ---- the parts ---- */
  const rgb = h => [16, 8, 0].map(s => Math.pow((h >> s & 255) / 255, 2.2));
  const BALL = [-9, 6.6, 0], SHIELD = [9, 6, 0], BOX = [0, -7.4, 3.9];
  function buildParts() {
    const parts = {};
    const add = (part, shape, at, colour, rough = .5, metal = 0, glow = 0) => {
      const out = parts[part] || (parts[part] = []), c = rgb(colour);
      const m = at && at.length === 16 ? at : move(...(at || [0, 0, 0]));
      for (let i = 0; i < shape.length; i += 6) {
        const p = point(m, [shape[i], shape[i + 1], shape[i + 2]]), x = shape[i + 3], y = shape[i + 4], z = shape[i + 5];
        out.push(p[0], p[1], p[2], m[0] * x + m[4] * y + m[8] * z, m[1] * x + m[5] * y + m[9] * z, m[2] * x + m[6] * y + m[10] * z, c[0], c[1], c[2], rough, metal, glow);
      }
    };
    const lying = (x, y, z) => mul(move(x, y, z), rotZ(PI / 2)), facing = (x, y, z) => mul(move(x, y, z), rotX(PI / 2));
    const steel = 0x9a9694, white = 0xf4efe6, dark = 0x2a2427;

    // stand and crossbar
    add('stand', rod(.62, -62, 1.1), 0, steel, .3, .9);
    add('stand', rod(.5, -10.2, 10.2), lying(0, 0, 0), steel, .3, .9);
    add('stand', rod(1.05, -1.1, 1.1), 0, dark, .5);
    add('stand', rod(.86, -.8, .8), lying(-9, 0, 0), dark, .5);
    add('stand', rod(.86, -.8, .8), lying(9, 0, 0), dark, .5);
    add('stand', brick(3.4, 1.5, .8), [0, -5, .6], dark, .5);
    add('stand', brick(3.4, 1.5, .8), [0, -9.8, .6], dark, .5);
    add('stand', rod(1.2, -45, -42), 0, dark, .5);
    for (let i = 0; i < 3; i++) add('stand', rod(.5, -28, 0), mul(rotY(i * 2 * PI / 3 + .5), mul(move(0, -43.5, 0), rotZ(.72))), steel, .3, .9);

    // black ball on its stem, with the probe in the middle
    add('ball', ballShape(3.3), BALL, 0x0f0d0e, .62);
    add('stem', rod(.34, 0, 3.6), [-9, 0, 0], steel, .3, .9);
    add('stem', lathe([[0, -.35], [.75, -.35], [.62, .3], [0, .3]]), [-9, 3.45, 0], dark, .5);
    add('probe', rod(.36, 3.7, 6.45), [-9, 0, 0], 0xd8d3cf, .2, 1);
    add('probe', ballShape(.5, 20), BALL, 0xff7a2f, .4, 0, .5);

    // white shield: six saucers on three rods, air sensor in the middle
    for (let i = 0; i < 6; i++) {
      const top = i === 5, y = 2 + i * 1.45, hole = top ? 0 : 1.7;
      add('saucer' + i, lathe([[hole, 1.12], [2.5, 1.12], [2.9, 1], [4.55, .1], [4.72, -.12], [4.6, -.2], [4.4, -.08], [2.75, .82], [2.4, .92], [hole, .92]], 56), [9, y, 0], white, .42);
      for (let k = 0; k < 3; k++) { const a = k * 2 * PI / 3 + .4; add('saucer' + i, rod(.27, 1.1, 1.36, 6), [9 + 2.3 * cos(a), y, 2.3 * sin(a)], steel, .3, .9); }
    }
    for (let k = 0; k < 3; k++) { const a = k * 2 * PI / 3 + .4; add('rods', rod(.14, 1.1, 10.9, 10), [9 + 2.3 * cos(a), 0, 2.3 * sin(a)], steel, .3, .9); }
    add('rods', rod(2.75, .75, 1.15, 40), [9, 0, 0], dark, .5);
    add('sht31', brick(1.5, 2.3, .18), [9, 6, 0], 0x6a2c91, .4);
    add('sht31', brick(.62, .62, .3), [9, 6.4, .2], 0x151315, .35);
    add('sht31', rod(.1, 0, .06, 12), facing(9, 6.4, .35), 0xd8d3cf, .3, 1);
    for (let i = 0; i < 4; i++) add('sht31', brick(.16, .2, .3), [8.45 + i * .37, 5.1, .1], 0xe8b84a, .25, 1);
    add('sht31', rod(.2, 1.1, 5), [9, 0, 0], dark, .6);

    // the box
    add('tray', slab(10, 10, 1.1, [[-.5, -3.2], [-.12, -3.05], [0, -2.7], [0, 2.4], [-.42, 2.4], [-.42, -2.75]]), BOX, 0xe9e3d8, .45);
    for (const [x, y] of [[-3.9, 3.9], [3.9, 3.9], [-3.9, -3.9], [3.9, -3.9]]) add('tray', rod(.55, -5, 0, 16), mul(move(BOX[0] + x, BOX[1] + y, BOX[2] + 2.3), rotX(PI / 2)), 0xe9e3d8, .45);
    add('tray', rod(.62, 0, .9, 6), [-2.6, BOX[1] + 4.95, BOX[2] - .6], dark, .5);
    add('tray', rod(.62, 0, .9, 6), [2.6, BOX[1] + 4.95, BOX[2] - .6], dark, .5);
    add('lid', slab(10, 10, 1.1, [[-.42, 0], [0, 0], [0, .55], [-.1, .8], [-.4, .92]]), [BOX[0], BOX[1], BOX[2] + 2.42], white, .4);
    for (const [x, y] of [[-3.9, 3.9], [3.9, 3.9], [-3.9, -3.9], [3.9, -3.9]]) add('lid', rod(.34, 0, .12, 16), facing(BOX[0] + x, BOX[1] + y, BOX[2] + 3.32), steel, .3, .9);
    // three bubbles from the logo, printed on the lid
    for (const [x, y, r, c] of [[-1.15, -1.1, 1.25, 0xff7a2f], [1.35, -.35, .85, 0xf3c03e], [-.05, 1.35, .6, 0x187a44]]) add('lid', rod(r, 0, .1, 40), facing(BOX[0] + x, BOX[1] + y, BOX[2] + 3.32), c, .5);
    add('led', rod(.24, 0, .2, 18), facing(BOX[0] + 2.75, BOX[1] + 3.9, BOX[2] + 3.32), 0x39d879, .3, 0, 1);

    // inside the box
    const at = (x, y, z) => [BOX[0] + x, BOX[1] + y, BOX[2] + z];
    add('base', brick(8, 5.4, .18), at(0, 1.4, -2.2), 0x1d6b3f, .5);
    add('board', brick(2.9, 5, .2), at(-2.3, 1.4, -1.3), 0x17161a, .4);
    add('board', brick(1.8, 2, .34), at(-2.3, 2.3, -1.05), 0xb9b4b0, .28, 1);
    add('board', brick(.9, .7, .34), at(-2.3, -.85, -1.05), 0xb9b4b0, .28, 1);
    add('board', brick(.5, .5, .2), at(-2.8, .45, -1.1), 0x0c0b0c, .3); add('board', brick(.3, .3, .2), at(-1.8, .4, -1.1), 0xff5a3c, .3, 0, .4);
    for (let i = 0; i < 12; i++) for (const s of [-1, 1]) add('board', brick(.14, .14, .8, .02, .02), at(-2.3 + s * 1.28, -.7 + i * .36, -1.55), 0xe8b84a, .25, 1);
    add('clock', brick(2, 2, .18), at(.7, 2.8, -1.4), 0x1c4f9c, .4);
    add('clock', rod(.68, 0, .28, 28), facing(BOX[0] + .85, BOX[1] + 2.8, BOX[2] - 1.32), 0xd0ccc8, .2, 1);
    add('clock', brick(.35, .9, .2), at(-.02, 2.8, -1.22), 0x0c0b0c, .3);
    add('card', brick(1.9, 2.3, .18), at(3, 2.7, -1.4), 0x1c4f9c, .4);
    add('card', brick(1.5, 1.4, .24), at(3, 2.35, -1.2), 0xb9b4b0, .3, 1);
    add('card', brick(1.1, 1.3, .1), at(3, 3.35, -1.2), 0x0c0b0c, .4); add('card', brick(.8, .5, .04), at(3, 3.6, -1.13), 0xf3c03e, .5);
    add('charger', brick(1.6, 2, .18), at(2.6, 0, -1.4), 0x1c4f9c, .4);
    add('charger', brick(.8, .6, .3), at(2.6, -.75, -1.15), 0xb9b4b0, .28, 1);
    add('charger', brick(.5, .6, .2), at(2.6, .2, -1.2), 0x0c0b0c, .3); add('charger', brick(.2, .14, .1), at(3.1, .6, -1.25), 0x3a96e0, .3, 0, .7);
    add('battery', brick(7.8, 2.1, .7, .3), at(0, -2.75, -2), 0x17161a, .5);
    add('battery', rod(.95, -3.4, 3.4, 32), lying(...at(0, -2.75, -1.1)), 0x18935a, .35);
    add('battery', rod(.97, 2.6, 3.42, 32), lying(...at(0, -2.75, -1.1)), 0xf4efe6, .4);
    add('battery', rod(.35, 3.4, 3.65, 20), lying(...at(0, -2.75, -1.1)), 0xd0ccc8, .2, 1);
    const wire = (a, b, c) => add('base', tube(curve(at(...a), at(a[0], a[1], a[2] + .5), at(b[0], b[1], b[2] + .5), at(...b), 12), .09, 6), 0, c, .5);
    wire([-.75, 1.9, -2.1], [.5, 1.6, -2.1], 0xf3c03e); wire([-.75, 1.4, -2.1], [2.2, 1.3, -2.1], 0xff7a2f); wire([-.75, .6, -2.1], [1.5, .2, -2.1], 0x3a96e0); wire([-.75, -.2, -2.1], [.8, -1, -2.1], 0xd9422e);
    return parts;
  }
  // Points that labels hold on to, and the part each one moves with.
  const ANCHOR = {
    ball: ['ball', BALL], probe: ['probe', BALL], shield: ['saucer3', [9, 6.6, 0]], sht31: ['sht31', [9, 6.2, 0]], stand: ['stand', [0, -17, 0]], hook: ['stand', [0, 0, 0]],
    box: ['tray', BOX], lid: ['lid', [BOX[0], BOX[1], BOX[2] + 3.4]], led: ['led', [BOX[0] + 2.75, BOX[1] + 3.9, BOX[2] + 3.4]],
    board: ['board', [-2.3, BOX[1] + 1.4, BOX[2] - 1]], clock: ['clock', [.7, BOX[1] + 2.8, BOX[2] - 1.2]], card: ['card', [3, BOX[1] + 2.7, BOX[2] - 1.1]],
    battery: ['battery', [0, BOX[1] - 2.75, BOX[2] - .2]], charger: ['charger', [2.6, BOX[1], BOX[2] - 1.1]]
  };
  const INSIDE = { base: 1.2, battery: 3.4, charger: 5, clock: 5.4, card: 5.8, board: 6.4 };

  /* ---- shaders ---- */
  const VS = `attribute vec3 p,n,c,m;uniform mat4 M,V,S;varying vec3 N,W,C,T;varying vec4 L;
void main(){vec4 w=M*vec4(p,1.);W=w.xyz;N=mat3(M[0].xyz,M[1].xyz,M[2].xyz)*n;C=c;T=m;L=S*w;gl_Position=V*w;}`;
  const FS = `precision highp float;varying vec3 N,W,C,T;varying vec4 L;uniform vec3 E;uniform float H,A,G;uniform sampler2D D;
float un(vec4 v){return dot(v,vec4(1.,1./255.,1./65025.,1./16581375.));}
float box(vec3 d,vec3 c,vec3 u,vec3 v,float a,float b,float s){float t=dot(d,c);if(t<=0.)return 0.;vec3 q=d/t;float x=abs(dot(q,u)),y=abs(dot(q,v));return (1.-smoothstep(a-s,a+s,x))*(1.-smoothstep(b-s,b+s,y));}
vec3 env(vec3 d,float r){float s=.04+r*.7;
 vec3 e=mix(vec3(.10,.075,.08),vec3(.36,.33,.34),smoothstep(-.7,.9,d.y));
 vec3 k=normalize(vec3(.35,.75,.62));vec3 ku=normalize(cross(vec3(0,1,0),k));e+=vec3(3.2,3.05,2.85)*box(d,k,ku,cross(k,ku),.55,.3,s)/(1.+r*1.5);
 vec3 b=normalize(vec3(.95,.15,-.25));vec3 bu=normalize(cross(vec3(0,1,0),b));e+=vec3(.8,1.05,1.35)*box(d,b,bu,cross(b,bu),.22,.9,s)/(1.+r);
 vec3 h=normalize(vec3(-.93,-.12,.36));vec3 hu=normalize(cross(vec3(0,1,0),h));e+=vec3(3.6,1.15,.22)*(.25+H*1.5)*box(d,h,hu,cross(h,hu),.4,.8,s)/(1.+r);
 return e;}
void main(){vec3 n=normalize(N),v=normalize(E-W);if(dot(n,v)<0.)n=-n;float r=T.x,mt=T.y;
 vec3 q=L.xyz/L.w*.5+.5;float sh=0.,bias=.0035;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)sh+=step(q.z-bias,un(texture2D(D,q.xy+vec2(float(i),float(j))*1.3/1024.)));
 sh=(q.x<0.||q.x>1.||q.y<0.||q.y>1.)?1.:sh/9.;
 vec3 l=normalize(vec3(.35,.75,.62)),w=normalize(vec3(-.93,-.12,.36));
 float nl=max(dot(n,l),0.)*sh;
 vec3 amb=mix(vec3(.17,.12,.12),vec3(.44,.42,.44),n.y*.5+.5);
 vec3 li=amb+vec3(1.75,1.65,1.52)*nl+vec3(1.9,.62,.12)*(.12+H)*pow(max(dot(n,w)*.7+.3,0.),1.6)+vec3(.22,.3,.42)*max(dot(n,normalize(vec3(.9,.1,-.4))),0.);
 vec3 f0=mix(vec3(.04),C,mt);float f=pow(1.-max(dot(n,v),0.),5.);vec3 F=f0+(max(vec3(1.-r),f0)-f0)*f;
 vec3 o=C*(1.-mt)*li*.78+env(reflect(-v,n),r)*F*(.45+.55*sh)*(mt>.5?.8:1.);
 o+=C*T.z*G*2.2;
 o=o*(2.51*o+.03)/(o*(2.43*o+.59)+.14);o=pow(clamp(o,0.,1.),vec3(.4545));
 float a=A<1.?clamp(A+f*.75+(o.r+o.g+o.b)*.06,0.,1.):1.;gl_FragColor=vec4(o*a,a);}`;
  const DV = 'attribute vec3 p;uniform mat4 M,S;void main(){gl_Position=S*M*vec4(p,1.);}';
  const DF = 'precision highp float;void main(){vec4 e=fract(gl_FragCoord.z*vec4(1.,255.,65025.,16581375.));gl_FragColor=e-e.yzww*vec4(1./255.,1./255.,1./255.,0.);}';

  window.Logger3D = function (canvas, opt = {}) {
    const fail = why => { if (opt.onFail) opt.onFail(why); return null; };
    let gl;
    try { gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power', failIfMajorPerformanceCaveat: !opt.force }); } catch (e) { /* handled below */ }
    if (!gl) return fail('no webgl');
    const program = (vs, fs) => {
      const p = gl.createProgram();
      for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); }
      ['p', 'n', 'c', 'm'].forEach((a, i) => gl.bindAttribLocation(p, i, a));
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
      const u = {}; for (const k of ['M', 'V', 'S', 'E', 'H', 'A', 'G', 'D']) u[k] = gl.getUniformLocation(p, k);
      return { p, u };
    };
    const main = program(VS, FS), depth = program(DV, DF);
    if (!main || !depth) return fail('shader');

    const parts = {};
    const load = (name, data, use) => {
      const o = parts[name] || (parts[name] = { buf: gl.createBuffer() });
      gl.bindBuffer(gl.ARRAY_BUFFER, o.buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), use || gl.STATIC_DRAW); o.count = data.length / 12;
    };
    const shapes = buildParts();
    for (const k in shapes) load(k, shapes[k]);

    const SIZE = 1024, tex = gl.createTexture(), fbo = gl.createFramebuffer(), rb = gl.createRenderbuffer();
    gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, SIZE, SIZE, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [['MIN_FILTER', 'NEAREST'], ['MAG_FILTER', 'NEAREST'], ['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE']]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], gl[v]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, SIZE, SIZE); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
    // light looks from the upper right front; orthographic, 60 units across
    const light = (() => { const k = 1 / 25, r = 1 / 60; const o = new Float32Array([k, 0, 0, 0, 0, k, 0, 0, 0, 0, -r, 0, 0, 0, 0, 1]); return mul(o, mul(rotX(Math.asin(.75 / hypot(.35, .75, .62))), rotY(-Math.atan2(.35, .62)))); })();

    const goal = { explode: 0, open: 0, xray: 0, heat: .25, led: 1, turn: -26, tilt: 8, zoom: 1, look: null };
    const now = { ...goal, lx: 0, ly: -.9, lz: 1 };
    const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    let seen = true, dead = false, raf = 0, last = 0, dragX = 0, dragY = 0, held = false, VP = null, mats = {}, W = 0, Hh = 0, cableKey = '', first = true;

    function place(name) {
      const e = now.explode, i = name.startsWith('saucer') ? +name[6] : -1;
      if (i >= 0) return move(e * 1.6, e * (i * 1.25 - .4), 0);
      if (name === 'rods') return move(e * 1.6, e * -1.6, 0);
      if (name === 'sht31') return move(e * 1.6, e * 2.2, e * 5.6);
      if (name === 'ball') return move(e * -2.2, e * 3.4, 0);
      if (name === 'lid' || name === 'led') {
        const z = BOX[2] + 2.4, y = BOX[1] + 5, a = -now.open * 1.9;         // hinge along the top edge
        return mul(move(e * -5.5, e * -1.2, e * 9), mul(move(0, y, z), mul(rotX(a), move(0, -y, -z))));
      }
      if (INSIDE[name]) return move(0, 0, INSIDE[name] * e + (name === 'base' ? 0 : now.open * .5));
      return move(0, 0, 0);
    }
    function cables() {
      const key = now.explode.toFixed(3); if (key === cableKey) return; cableKey = key;
      const out = [], c = rgb(0x1a1618), e = now.explode;
      const put = pts => { const t = tube(pts, .2, 8); for (let i = 0; i < t.length; i += 6) out.push(t[i], t[i + 1], t[i + 2], t[i + 3], t[i + 4], t[i + 5], c[0], c[1], c[2], .6, 0, 0); };
      const g = [-2.6, BOX[1] + 5.8, BOX[2] - .6], h = [2.6, g[1], g[2]];
      put(curve([-9, -.4, 0], [-9, -4.5, 1], [-3, .8, 4], g));
      put(curve([9 + e * 1.6, .8 - e * 1.6, 0], [9 + e * 1.6, -4.5, 1], [3, .8, 4], h));
      load('cable', out, gl.DYNAMIC_DRAW);
    }
    function bind(o, full) {
      gl.bindBuffer(gl.ARRAY_BUFFER, o.buf);
      for (let i = 0; i < 4; i++) { if (i === 0 || full) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 48, i * 12); } else gl.disableVertexAttribArray(i); }
    }
    function draw(t) {
      const r = canvas.getBoundingClientRect(), dpr = min(window.devicePixelRatio || 1, opt.maxDpr || 2);
      W = r.width; Hh = r.height; if (!W || !Hh) return;
      const pw = Math.round(W * dpr), ph = Math.round(Hh * dpr);
      if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
      cables(); mats = {}; for (const k in parts) mats[k] = place(k);

      const sway = calm || !opt.sway ? 0 : sin(t / 2600) * 7;
      const yaw = (now.turn + dragX + sway) * PI / 180, pitch = clamp(now.tilt + dragY, -60, 80) * PI / 180;
      const f = 3.6, asp = W / Hh, half = lerp(14.4, 19.5, now.explode), dist = f * half / min(asp / 1.02, 1) / now.zoom;
      const view = mul(move(0, 0, -dist), mul(rotX(pitch), mul(rotY(yaw), move(-now.lx, -now.ly, -now.lz))));
      VP = mul(persp(f, asp, max(.5, dist - 70), dist + 90), view);
      const eye = [0, 1, 2].map(i => -(view[i * 4] * view[12] + view[i * 4 + 1] * view[13] + view[i * 4 + 2] * view[14]));

      gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, SIZE, SIZE); gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(depth.p); gl.uniformMatrix4fv(depth.u.S, false, light);
      const ghost = k => k === 'ball' || k.startsWith('saucer');
      for (const k in parts) { if (now.xray > .3 && ghost(k)) continue; gl.uniformMatrix4fv(depth.u.M, false, mats[k]); bind(parts[k], false); gl.drawArrays(gl.TRIANGLES, 0, parts[k].count); }

      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, pw, ph); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(main.p); gl.uniformMatrix4fv(main.u.V, false, VP); gl.uniformMatrix4fv(main.u.S, false, light); gl.uniform3fv(main.u.E, eye);
      gl.uniform1f(main.u.H, now.heat); gl.uniform1i(main.u.D, 0); gl.bindTexture(gl.TEXTURE_2D, tex);
      const paint = (k, a) => { gl.uniform1f(main.u.A, a); gl.uniform1f(main.u.G, k === 'led' ? now.led : k === 'probe' ? now.xray : 1); gl.uniformMatrix4fv(main.u.M, false, mats[k]); bind(parts[k], true); gl.drawArrays(gl.TRIANGLES, 0, parts[k].count); };
      const see = now.xray > .01;
      for (const k in parts) if (!(see && ghost(k))) paint(k, 1);
      if (see) {
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
        for (const k in parts) if (ghost(k)) paint(k, lerp(.999, k === 'ball' ? .22 : .12, now.xray));
        gl.depthMask(true);
      }
      if (opt.onDraw) opt.onDraw(api);
    }
    function frame(t) {
      raf = 0; if (dead || !seen || document.hidden) return;
      const dt = min(.05, (t - last) / 1000 || .016); last = t;
      const k = calm || first ? 1 : 1 - Math.exp(-dt * 7); let moving = false;
      for (const n of ['explode', 'open', 'xray', 'heat', 'led', 'turn', 'tilt', 'zoom']) { now[n] = lerp(now[n], goal[n], k); if (abs(now[n] - goal[n]) > .002) moving = true; else now[n] = goal[n]; }
      let aim = [lerp(.3, -.6, now.explode), lerp(-.9, 1.4, now.explode), lerp(1, 3, now.explode)];
      const a = goal.look && ANCHOR[goal.look]; if (a) aim = point(place(a[0]), a[1]);
      ['lx', 'ly', 'lz'].forEach((n, i) => { now[n] = lerp(now[n], aim[i], k); if (abs(now[n] - aim[i]) > .005) moving = true; });
      if (!held && dragY) { dragY *= 1 - min(1, dt * 2); if (abs(dragY) < .05) dragY = 0; else moving = true; }
      first = false; draw(t);
      if (moving || held || (opt.sway && !calm)) raf = requestAnimationFrame(frame);
    }
    const wake = () => { if (!raf && !dead && seen) { last = performance.now(); raf = requestAnimationFrame(frame); } };

    const off = [];
    const on = (el, ev, fn, o) => { el.addEventListener(ev, fn, o); off.push(() => el.removeEventListener(ev, fn, o)); };
    if (opt.drag !== false) {
      let x = 0, y = 0;
      canvas.style.touchAction = 'pan-y'; canvas.style.cursor = 'grab';
      on(canvas, 'pointerdown', e => { held = true; x = e.clientX; y = e.clientY; canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing'; wake(); });
      on(canvas, 'pointermove', e => { if (!held) return; dragX += (e.clientX - x) * .45; if (e.pointerType === 'mouse') dragY = clamp(dragY + (e.clientY - y) * .3, -40, 50); x = e.clientX; y = e.clientY; wake(); });
      const drop = () => { held = false; canvas.style.cursor = 'grab'; };
      on(canvas, 'pointerup', drop); on(canvas, 'pointercancel', drop);
    }
    on(canvas, 'webglcontextlost', e => { e.preventDefault(); dead = true; fail('context lost'); });
    on(document, 'visibilitychange', wake);
    let ro, io;
    if (window.ResizeObserver) { ro = new ResizeObserver(wake); ro.observe(canvas); }
    if (window.IntersectionObserver) { io = new IntersectionObserver(es => { seen = es[es.length - 1].isIntersecting; wake(); }); io.observe(canvas); }

    const api = {
      set(v) { for (const k in v) if (k in goal) goal[k] = k === 'look' ? v[k] : k === 'zoom' ? clamp(+v[k], .25, 5) : k === 'turn' || k === 'tilt' ? +v[k] : clamp(+v[k], 0, 1); if ('turn' in v) dragX = opt.keepDrag ? dragX : 0; wake(); return api; },
      get: () => ({ ...now }),
      project(name) {
        const a = ANCHOR[name]; if (!a || !VP || !mats[a[0]]) return null;
        const w = point(mats[a[0]], a[1]), c = point(VP, w);
        return { x: (c[0] / c[3] * .5 + .5) * W, y: (.5 - c[1] / c[3] * .5) * Hh };
      },
      parts: Object.keys(ANCHOR),
      destroy() { dead = true; cancelAnimationFrame(raf); off.forEach(f => f()); if (ro) ro.disconnect(); if (io) io.disconnect(); const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); }
    };
    wake();
    return api;
  };
})();
