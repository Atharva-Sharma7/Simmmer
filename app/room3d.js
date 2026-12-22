/* Small 3D rooms for the simulator lab. Plain WebGL 2, no library.
 * Every room is built from a few shapes when it is opened, so there are no models or pictures to download.
 *
 *   const R = Room3D(canvas, { onDraw, onFail, drag: true });
 *   R.open(room)                 room: a function that gets the drawing tools and places things (see rooms.js)
 *   R.set({ hour, cloud, work, level, pose, fan, wipe, led, logger })
 *   R.look(place)                move the camera to a named place, or null for the whole room
 *   R.project(place)             where a named place is on the screen, in CSS pixels
 *   R.picture(room, w, h)        a still of a room, as ImageData
 */
(function () {
'use strict';
const { sin, cos, PI, min, max, abs, sqrt, hypot, sign } = Math;
const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => min(b, max(a, x));
const FLOATS = 18;

/* ---------- building: shapes go into one list of points ---------- */
function build(room) {
  const v = [], ix = [], spots = {}, fires = [], steam = [], foot = [];
  let m = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], n = m, born = 0, origin = [0, 0, 0];
  let fx = { e: 0, t: .16, k: 0, a: 0, s: 0 };
  const mul = (a, b) => {
    const o = []; for (let c = 0; c < 4; c++) for (let r = 0; r < 3; r++) o[c * 3 + r] = a[r] * b[c * 3] + a[3 + r] * b[c * 3 + 1] + a[6 + r] * b[c * 3 + 2] + (c === 3 ? a[9 + r] : 0);
    return o;
  };
  const cof = a => [a[4] * a[8] - a[5] * a[7], a[5] * a[6] - a[3] * a[8], a[3] * a[7] - a[4] * a[6], a[2] * a[7] - a[1] * a[8], a[0] * a[8] - a[2] * a[6], a[1] * a[6] - a[0] * a[7], a[1] * a[5] - a[2] * a[4], a[2] * a[3] - a[0] * a[5], a[0] * a[4] - a[1] * a[3]];
  const point = (x, y, z) => [m[0] * x + m[3] * y + m[6] * z + m[9], m[1] * x + m[4] * y + m[7] * z + m[10], m[2] * x + m[5] * y + m[8] * z + m[11]];
  const rgb = c => { const x = parseInt(c.length < 5 ? c.replace(/[^#]/g, '$&$&').slice(1) : c.slice(1), 16); return [x >> 16, x >> 8 & 255, x & 255].map(i => i / 255); };
  let col = [1, 1, 1];
  const put = (x, y, z, a, b, c) => {
    const p = point(x, y, z), q = [n[0] * a + n[3] * b + n[6] * c, n[1] * a + n[4] * b + n[7] * c, n[2] * a + n[5] * b + n[8] * c], l = hypot(...q) || 1, o = fx.o || origin;
    v.push(p[0], p[1], p[2], q[0] / l, q[1] / l, q[2] / l, col[0], col[1], col[2], fx.e, o[0], o[1], o[2], fx.t, fx.k, fx.a, fx.s, born);
    return v.length / FLOATS - 1;
  };
  const tri = (a, b, c) => {   // turned to face outwards
    const A = a * FLOATS, B = b * FLOATS, C = c * FLOATS, ux = v[B] - v[A], uy = v[B + 1] - v[A + 1], uz = v[B + 2] - v[A + 2], wx = v[C] - v[A], wy = v[C + 1] - v[A + 1], wz = v[C + 2] - v[A + 2];
    const x = uy * wz - uz * wy, y = uz * wx - ux * wz, z = ux * wy - uy * wx;
    if (hypot(x, y, z) < 1e-9) return;
    x * (v[A + 3] + v[B + 3] + v[C + 3]) + y * (v[A + 4] + v[B + 4] + v[C + 4]) + z * (v[A + 5] + v[B + 5] + v[C + 5]) < 0 ? ix.push(a, c, b) : ix.push(a, b, c);
  };
  const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
  const within = (t, f) => { const a = m, b = n; m = mul(m, t); n = cof(m); f(); m = a; n = b; };
  const turn = (x, y, z, r = 0, s = 1) => [cos(r) * s, 0, -sin(r) * s, 0, s, 0, sin(r) * s, 0, cos(r) * s, x, y, z];

  let open = false;
  const D = {
    outdoors() { open = true; },   // the sun heats what it shines on
    fine: 1,   // below 1, round shapes get fewer triangles
    rnd: (i => () => { i = (i * 16807) % 2147483647; return i / 2147483647; })(4711),
    // a group of shapes, moved and turned together. As a thing standing in the room it drops in by itself
    group(x, y, z, r, f, s) { within(turn(x, y, z, r, s), f); },
    thing(x, z, r, f) { const a = origin; born += .07; within(turn(x, 0, z, r), () => { origin = point(0, 0, 0); f(); }); origin = a; },
    // light, heat and movement for the shapes inside: e glow, t warmth 0 to 1, k movement, a its phase or speed, s switch
    fx(o, f) { const a = fx; fx = { ...fx, ...o }; if (o.at) fx.o = point(...o.at); if (o.axis) { const d = [0, 1, 2].map(r => m[r] * o.axis[0] + m[3 + r] * o.axis[1] + m[6 + r] * o.axis[2]), i = [0, 1, 2].reduce((p, q) => abs(d[q]) > abs(d[p]) ? q : p); fx.k = 2 + i; fx.a = (o.a ?? 1) * sign(d[i]); } f(); fx = a; },
    box(c, x, y, z, w, h, d, b = .018) {
      col = rgb(c); b = min(b, w * .3, h * .3, d * .3); const id = [], H = [w / 2, h / 2, d / 2], at = [x, y + h / 2, z], s = i => [i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1];
      if (abs(point(x, y, z)[1]) < .06 && h > .08) foot.push([point(x - w / 2, 0, z - d / 2), point(x + w / 2, 0, z - d / 2), point(x + w / 2, 0, z + d / 2), point(x - w / 2, 0, z + d / 2)]);
      for (let i = 0; i < 8; i++) for (let a = 0; a < 3; a++) { const e = s(i), p = [0, 1, 2].map(j => at[j] + e[j] * (H[j] - (j === a ? 0 : b))), q = [0, 0, 0]; q[a] = e[a]; id.push(put(...p, ...q)); }
      for (let a = 0; a < 3; a++) { const A = 1 << a, B = 1 << (a + 1) % 3, C = 1 << (a + 2) % 3; for (const g of [0, A]) quad(id[g * 3 + a], id[(g + B) * 3 + a], id[(g + B + C) * 3 + a], id[(g + C) * 3 + a]);
        for (const g of [0, A]) for (const k of [0, B]) quad(id[(g + k) * 3 + a], id[(g + k + C) * 3 + a], id[(g + k + C) * 3 + (a + 1) % 3], id[(g + k) * 3 + (a + 1) % 3]); }
      for (let i = 0; i < 8; i++) tri(id[i * 3], id[i * 3 + 1], id[i * 3 + 2]);
    },
    // one flat piece that only shows from the front, so walls never hide the room
    face(c, ...p) { col = rgb(c); const [a, b] = p, d = p[p.length - 1], u = b.map((x, i) => x - a[i]), w = d.map((x, i) => x - a[i]), q = cross(u, w), id = p.map(x => put(...x, ...q)); for (let i = 1; i + 1 < id.length; i++) tri(id[0], id[i], id[i + 1]); },
    size(w, h, d, f) { within([w, 0, 0, 0, h, 0, 0, 0, d, 0, 0, 0], f); },
    // a side view, turned around an upright line: [[distance, height], ...]. from and to give a part of the turn
    lathe(c, x, y, z, p, k = 24, from = 0, to = 2 * PI) {
      if (k > 8) k = Math.round(k * D.fine);
      col = rgb(c); const g = [], ok = (a, b) => a && b && a[0] * b[0] + a[1] * b[1] > .6;
      for (let i = 0; i + 1 < p.length; i++) { const a = p[i + 1][0] - p[i][0], b = p[i + 1][1] - p[i][1], l = hypot(a, b) || 1; g.push([b / l, -a / l]); }
      if (abs(point(x, y + min(...p.map(q => q[1])), z)[1]) < .06 && to - from > 6) { const r = max(...p.filter(q => q[1] < p[0][1] + .5).map(q => q[0])); foot.push(Array.from({ length: 12 }, (_, i) => point(x + r * cos(i / 6 * PI), 0, z + r * sin(i / 6 * PI)))); }
      g.forEach((q, i) => { const a = ok(g[i - 1], q) ? [g[i - 1][0] + q[0], g[i - 1][1] + q[1]] : q, b = ok(g[i + 1], q) ? [g[i + 1][0] + q[0], g[i + 1][1] + q[1]] : q; let u, w;
        for (let j = 0; j <= k; j++) { const h = lerp(from, to, j / k), C = cos(h), S = sin(h), U = put(x + p[i][0] * C, y + p[i][1], z + p[i][0] * S, a[0] * C, a[1], a[0] * S), W = put(x + p[i + 1][0] * C, y + p[i + 1][1], z + p[i + 1][0] * S, b[0] * C, b[1], b[0] * S); if (j) quad(u, U, W, w); u = U; w = W; } });
    },
    can(c, x, y, z, r, h, r2 = r, k = 24) { const b = min(.018, h * .3, r * .4); D.lathe(c, x, y, z, [[0, 0], [r - b, 0], [r, b], [r2, h - b], [r2 - b, h], [0, h]], k); },
    ball(c, x, y, z, r, w = 1, h = 1, d = 1, k = 18) { const j = k > 12 ? 9 : 6; within([w, 0, 0, 0, h, 0, 0, 0, d, x, y, z], () => D.lathe(c, 0, 0, 0, Array.from({ length: j + 1 }, (_, i) => [r * sin(i / j * PI), -r * cos(i / j * PI)]), k)); },
    rod(c, a, b, r, r2 = r, k = 12) {   // a round bar between two points
      const d = [0, 1, 2].map(i => b[i] - a[i]), l = hypot(...d) || 1, u = d.map(i => i / l), s = abs(u[1]) > .9 ? [1, 0, 0] : [0, 1, 0];
      let e = [u[1] * s[2] - u[2] * s[1], u[2] * s[0] - u[0] * s[2], u[0] * s[1] - u[1] * s[0]]; const f = hypot(...e); e = e.map(i => i / f); const g = [e[1] * u[2] - e[2] * u[1], e[2] * u[0] - e[0] * u[2], e[0] * u[1] - e[1] * u[0]];
      within([...e, ...u, ...g, ...a], () => D.lathe(c, 0, 0, 0, [[0, -r * .8], [r * .7, -r * .5], [r, 0], [r2, l], [r2 * .7, l + r2 * .5], [0, l + r2 * .8]], k));
    },
    tip(x, y, z, a, f, s) { within([1, 0, 0, 0, cos(a), sin(a), 0, -sin(a), cos(a), x, y, z], f, s); },       // leaning forwards or back
    roll(x, y, z, a, f) { within([cos(a), sin(a), 0, -sin(a), cos(a), 0, 0, 0, 1, x, y, z], f); },         // leaning sideways
    spot(name, x, y, z) { spots[name] = point(x, y, z); },
    fire(x, y, z, power, s = 0) { fires.push([...point(x, y, z), power, s]); },      // lights the room and warms it
    steam(x, y, z, size = 1, s = 0) { steam.push([...point(x, y, z), size, s]); }
  };
  room(D);
  return { v: new Float32Array(v), ix: new Uint32Array(ix), spots, fires: fires.slice(0, 5), steam: steam.slice(0, 8), foot, open };
}

/* ---------- drawing ---------- */
// movements: 1 flame, 2 to 4 spin around x, y or z, 5 sway, 6 stir, 7 press down and up, 8 roll along a belt
const MOVE = `
uniform float T,B,W,F; uniform float Z[12];
vec3 move(inout vec3 nn){
  vec3 q=p; int k=int(o2.x+.5); float a=o2.y;
  if(k==1){ float f=.62+.24*sin(T*9.+a*5.)+.14*sin(T*17.+a*11.); q=o+(p-o)*vec3(.8+.2*f,f*(.35+.65*W),.8+.2*f); q.x+=(p.y-o.y)*.12*sin(T*6.+a*3.); }
  else if(k>=2&&k<=4){ float h=a>50.||a<-50.?F*sign(a):T*a*(.15+.85*W); float C=cos(h),S=sin(h); vec3 d=p-o,e=nn;
    if(k==2){ q=o+vec3(d.x,C*d.y-S*d.z,S*d.y+C*d.z); nn=vec3(e.x,C*e.y-S*e.z,S*e.y+C*e.z); }
    else if(k==3){ q=o+vec3(C*d.x+S*d.z,d.y,C*d.z-S*d.x); nn=vec3(C*e.x+S*e.z,e.y,C*e.z-S*e.x); }
    else { q=o+vec3(C*d.x-S*d.y,S*d.x+C*d.y,d.z); nn=vec3(C*e.x-S*e.y,S*e.x+C*e.y,e.z); } }
  else if(k==5){ float h=.035*sin(T*1.5+a); q.x+=(p.y-o.y)*h; q.z+=(p.y-o.y)*.02*sin(T*1.1+a*2.); }
  else if(k==6){ q+=vec3(.05*sin(T*2.6+a),.012*sin(T*5.2+a),.04*cos(T*2.6+a)); }
  else if(k==7){ float h=fract(T*.45*(.25+.75*W)+a); q.y-=.2*smoothstep(.45,.6,h)*(1.-smoothstep(.72,.95,h)); }
  else if(k==8){ q.x+=mod(p.x-o.x+T*.32*W+a,a)-(p.x-o.x); }
  float g=clamp((B-b)*2.2,0.,1.)-1., s=1.+2.3*g*g*g+1.3*g*g;
  return o+(q-o)*s*Z[int(o2.z+.5)];
}`;
const VS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec4 c; layout(location=3) in vec4 o1; layout(location=4) in vec4 o3;
#define o o1.xyz
#define o2 o3.xyz
#define b o3.w
uniform mat4 V,L; ${MOVE}
out vec3 P,N; out vec4 C; out float H; out vec3 Q; flat out int K;
void main(){ vec3 m=n; P=move(m); N=m; C=c; H=o1.w; K=int(o3.x+.5); vec4 l=L*vec4(P+n*.02,1.); Q=l.xyz*.5+.5; gl_Position=V*vec4(P,1.); }`;
const FS = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 P,N; in vec4 C; in float H; in vec3 Q; flat in int K; out vec4 R;
uniform sampler2DShadow D; uniform sampler2D A; uniform vec3 S,SC,UP,DN,E; uniform vec4 I[5]; uniform float X,W,T,G,O; uniform vec2 AR;
vec3 heat(float t){ t=clamp(t,0.,1.)*5.; vec3 k[6]=vec3[6](vec3(.10,.05,.25),vec3(.33,.08,.52),vec3(.75,.12,.42),vec3(.96,.35,.12),vec3(.99,.75,.18),vec3(1.,.98,.86)); int i=int(min(t,4.)); return mix(k[i],k[i+1],t-float(i)); }
float shade(){ if(Q.z>1.) return 1.; float s=0.; for(int i=0;i<9;i++){ vec2 d=vec2(float(i%3)-1.,float(i/3)-1.)*1.35/2048.; s+=texture(D,vec3(Q.xy+d,Q.z-.0012)); } return s/9.; }
void main(){
  vec3 n=normalize(N), c=pow(C.rgb,vec3(2.2)); float y=P.y;
  bool floorish=n.y>.9&&y<.03;
  float ao=floorish?1.-.62*texture(A,P.xz/AR+.5).r:mix(.62,1.,smoothstep(-.05,.55,y+max(0.,n.y)));
  float sun=max(dot(n,S),0.); if(sun>0.) sun*=shade();
  vec3 l=mix(DN,UP,n.y*.5+.5)*ao+SC*sun; float warm=0.;
  for(int i=0;i<5;i++){ vec3 d=I[i].xyz-P; float r=dot(d,d)+.06, f=max(dot(n,d)/sqrt(r),0.)*.85+.15; l+=vec3(1.,.42,.12)*f*I[i].w/r*.5*G; warm+=f*I[i].w/(r+.35); }
  vec3 v=c*l; float e=C.a; if(e>0.) v=mix(v,c*(.85+.42*e),min(e,1.)); else if(e<0.) v=mix(vec3(.03,.05,.13),c*1.2,3.-2.*G);
  vec3 w=normalize(E-P); v+=pow(1.-max(dot(n,w),0.),4.)*.05*UP;
  v=mix(v,1.-.4*exp(-(v-.6)/.4),step(.6,v)); v=pow(v,vec3(1./2.2));
  if(gl_FragCoord.x>X){ float t=H*.62+O*sun*.5+warm*.75*(.55+.45*W)+(K==1?.35:0.)+.012*sin(length(P.xz-I[0].xz)*10.-T*4.)*min(warm*3.,1.); v=heat(t)*(.8+.2*max(dot(n,normalize(vec3(.3,.8,.5))),0.)); }
  R=vec4(v,1.);
}`;
const SVS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec4 c; layout(location=3) in vec4 o1; layout(location=4) in vec4 o3;
#define o o1.xyz
#define o2 o3.xyz
#define b o3.w
uniform mat4 L; ${MOVE}
void main(){ vec3 m=n; gl_Position=L*vec4(move(m),1.); if(c.a>.5||c.a<0.) gl_Position=vec4(2.,2.,2.,1.); }`;
const SFS = `#version 300 es
precision mediump float; void main(){}`;
const PVS = `#version 300 es
uniform mat4 V; uniform vec4 J[8]; uniform float T,W,PX,B; uniform float Z[12]; uniform float JS[8]; out float a; out float h;
float r(float x){ return fract(sin(x*78.233)*43758.5453); }
void main(){ int i=gl_VertexID%8, j=gl_VertexID/8; float u=r(float(gl_VertexID)), t=fract(T*(.16+.1*u)+u*7.), s=J[i].w;
  vec3 q=J[i].xyz+vec3(sin(t*6.+u*20.)*.1+(r(u+1.)-.5)*.14, t*1.15, cos(t*5.+u*30.)*.07+(r(u+2.)-.5)*.14)*s;
  gl_Position=V*vec4(q,1.); gl_PointSize=PX*s*(.16+t*.42)/gl_Position.w; a=s>0.?sin(t*3.1416)*.34*(.2+.8*W)*Z[int(JS[i])]*clamp(B-.8,0.,1.):0.; h=1.-t; if(a<=0.) gl_Position=vec4(2.,2.,2.,1.); }`;
const PFS = `#version 300 es
precision mediump float; in float a,h; out vec4 R; uniform float X;
void main(){ float d=length(gl_PointCoord-.5)*2., k=a*smoothstep(1.,.15,d); vec3 c=gl_FragCoord.x>X?mix(vec3(.75,.12,.42),vec3(.99,.75,.18),h):vec3(1.); R=vec4(c*k,k); }`;

const mat = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
const norm = a => { const l = hypot(...a); return a.map(x => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const view = (e, t) => { const z = norm([0, 1, 2].map(i => e[i] - t[i])), x = norm(cross([0, 1, 0], z)), y = cross(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]); };
const flat = (r, n, f) => new Float32Array([1 / r, 0, 0, 0, 0, 1 / r, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]);
const lens = (f, asp, n, r) => new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (r + n) / (n - r), -1, 0, 0, 2 * r * n / (n - r), 0]);
const FOV = 1 / Math.tan(13 * PI / 180), AREA = [8, 7];

window.Room3D = function (canvas, opt = {}) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, failIfMajorPerformanceCaveat: !opt.force });
  if (!gl) { opt.onFail?.(); return null; }
  const program = (a, b) => {
    const g = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, a], [gl.FRAGMENT_SHADER, b]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(g, h); }
    gl.linkProgram(g); const u = {}; for (let i = 0; i < gl.getProgramParameter(g, gl.ACTIVE_UNIFORMS); i++) { const k = gl.getActiveUniform(g, i).name; u[k.replace('[0]', '')] = gl.getUniformLocation(g, k); } return { g, u };
  };
  const main = program(VS, FS), dark = program(SVS, SFS), puff = program(PVS, PFS);
  const N = 2048, depth = gl.createTexture(), dfb = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, depth); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, N, N);
  for (const [k, x] of [[gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x);
  gl.bindFramebuffer(gl.FRAMEBUFFER, dfb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  const empty = gl.createVertexArray();

  function load(room) {
    const b = build(room), vao = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer(), ao = gl.createTexture();
    gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, b.v, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, b.ix, gl.STATIC_DRAW);
    [[3, 0], [3, 3], [4, 6], [4, 10], [4, 14]].forEach(([s, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, s, gl.FLOAT, false, FLOATS * 4, o * 4); }); gl.bindVertexArray(null);
    // soft dark patches where things meet the floor
    const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 256; c.height = 224; x.fillStyle = '#000'; x.fillRect(0, 0, 256, 224); x.shadowColor = '#fff'; x.shadowOffsetX = 2000; x.fillStyle = '#fff';
    for (const [blur, a] of [[26, .5], [9, .6]]) { x.shadowBlur = blur; x.globalAlpha = a; for (const f of b.foot) { x.beginPath(); f.forEach(p => x.lineTo((p[0] / AREA[0] + .5) * 256 - 2000, (p[2] / AREA[1] + .5) * 224)); x.fill(); } }
    gl.bindTexture(gl.TEXTURE_2D, ao); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return { ...b, vao, ao, count: b.ix.length, drop() { gl.deleteVertexArray(vao); gl.deleteBuffer(vb); gl.deleteBuffer(ib); gl.deleteTexture(ao); } };
  }

  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const now = { hour: 12, cloud: 0, work: .5, level: 0, pose: 0, fan: 0, wipe: 1, led: 1, logger: 1 }, eased = { cloud: 0, work: .5, fan: 0, wipe: 1, night: 0, z: Array(12).fill(1) };
  let R = null, age = 0, time = 0, spin = 0, last = 0, raf = 0, seen = true, ratio = 0, slow = 0;
  const cam = { yaw: .62, tilt: .44, x: 0, y: 1.05, z: 0, zoom: 1, wide: .97, high: .94 }, aim = { ...cam }; let V = null;
  const box = [[-3.47, -.27, -2.93], [3.47, -.27, -2.93], [3.47, -.27, 2.93], [-3.47, -.27, 2.93], [-3.47, 2.8, -2.93], [3.47, 2.8, -2.93], [-3.47, 2.8, 2.93]];

  // The sun moves with the hour. After seven in the evening the lamps take over.
  function light(hour, cloud) {   // cloud, 0 to 1: a dimmer sun and more light from the whole sky
    const day = clamp((hour - 5.3) / 1.6, 0, 1) * clamp((19.3 - hour) / 1.5, 0, 1), k = clamp((hour - 6) / 12.6, 0, 1), a = lerp(-1.15, 1.0, k), up = .55 + .85 * sin(PI * k), low = 1 - sin(PI * clamp(k, .04, .96));
    return { day, dir: norm([sin(a) * .95, up, .95]), sun: [1.12, lerp(1.0, .66, low), lerp(.84, .34, low)].map(x => x * day * (1 - .72 * cloud)), up: [lerp(.20, .50, day), lerp(.25, .54, day), lerp(.40, .56, day)].map((x, i) => x + cloud * day * [.05, .10, .16][i]), down: [lerp(.24, .42, day), lerp(.17, .33, day), lerp(.18, .27, day)] };
  }
  const channels = s => [1, +(s.pose === 0), +(s.pose === 1), +(s.pose < 2), +(s.level === 0), +(s.level === 1), +(s.level === 2), s.logger, s.led, 1, 1, 1];   // the switches that shapes can hang on

  function draw(room, w, h, s, c, fb) {
    const asp = w / h, l = light(s.hour, s.cloud); let d = 14;
    const eye = k => [c.x + sin(c.yaw) * cos(c.tilt) * k, c.y + sin(c.tilt) * k, c.z + cos(c.yaw) * cos(c.tilt) * k];
    let sx = 0, sy = 0; const P = k => { const l = lens(FOV, asp, max(.5, k - 7), k + 9); l[8] = sx; l[9] = sy; return mat(l, view(eye(k), [c.x, c.y, c.z])); };
    for (let i = 0; i < 7; i++) { const M = P(d); let a = 9, b = -9, e = 9, f = -9; for (const p of box) { const W = M[3] * p[0] + M[7] * p[1] + M[11] * p[2] + M[15], X = (M[0] * p[0] + M[4] * p[1] + M[8] * p[2] + M[12]) / W, Y = (M[1] * p[0] + M[5] * p[1] + M[9] * p[2] + M[13]) / W; a = min(a, X); b = max(b, X); e = min(e, Y); f = max(f, Y); } sx += (a + b) / 2; sy += (e + f) / 2; d *= max((b - a) / 2 / c.wide, (f - e) / 2 / c.high); }
    sx /= c.zoom; sy /= c.zoom;
    d /= c.zoom; V = P(d);
    const LV = mat(flat(5.2, .5, 22), view(l.dir.map((x, i) => x * 11 + [0, .8, 0][i]), [0, .8, 0]));
    const common = u => { gl.uniform1f(u.T, time); gl.uniform1f(u.B, s.age); gl.uniform1f(u.W, s.work); gl.uniform1f(u.F, spin); gl.uniform1fv(u.Z, s.z); };
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.bindVertexArray(room.vao);
    if (l.day > 0) { gl.bindFramebuffer(gl.FRAMEBUFFER, dfb); gl.viewport(0, 0, N, N); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(dark.g); gl.uniformMatrix4fv(dark.u.L, false, LV); common(dark.u); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2); gl.drawElements(gl.TRIANGLES, room.count, gl.UNSIGNED_INT, 0); gl.disable(gl.POLYGON_OFFSET_FILL); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb || null); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(main.g); const u = main.u;
    gl.uniformMatrix4fv(u.V, false, V); gl.uniformMatrix4fv(u.L, false, LV); common(u); gl.uniform3fv(u.S, l.dir); gl.uniform3fv(u.SC, l.sun); gl.uniform3fv(u.UP, l.up); gl.uniform3fv(u.DN, l.down); gl.uniform3fv(u.E, eye(d)); gl.uniform2fv(u.AR, AREA);
    const F = new Float32Array(20); room.fires.forEach((f, i) => { const g = f[3] * s.z[f[4]] * s.work * (1 + .1 * sin(time * 11 + i * 2) + .06 * sin(time * 23 + i)); F.set([f[0], f[1], f[2], g], i * 4); });
    gl.uniform4fv(u.I, F); gl.uniform1f(u.G, lerp(1.5, 1, l.day)); gl.uniform1f(u.O, room.open ? 1 : 0); gl.uniform1f(u.X, s.wipe * w); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, depth); gl.uniform1i(u.D, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, room.ao); gl.uniform1i(u.A, 1); gl.activeTexture(gl.TEXTURE0);
    gl.drawElements(gl.TRIANGLES, room.count, gl.UNSIGNED_INT, 0);
    if (room.steam.length) { gl.bindVertexArray(empty); gl.useProgram(puff.g); const p = puff.u, J = new Float32Array(32), JS = new Float32Array(8); room.steam.forEach((q, i) => { J.set(q.slice(0, 4), i * 4); JS[i] = q[4]; }); gl.uniformMatrix4fv(p.V, false, V); gl.uniform4fv(p.J, J); gl.uniform1fv(p.JS, JS); gl.uniform1f(p.PX, h * FOV * .5); gl.uniform1f(p.X, s.wipe * w); common(p); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.drawArrays(gl.POINTS, 0, 8 * 14); gl.depthMask(true); gl.disable(gl.BLEND); }
    gl.bindVertexArray(null);
  }

  function frame(t) {
    raf = 0; if (!R || !seen) return;
    const dt = min(.05, last ? (t - last) / 1000 : .016), still = calm.matches; last = t; age += still ? 9 : dt; time += still ? 0 : dt; const k = still ? 1 : 1 - Math.exp(-dt * 6);
    for (const i of ['work', 'fan', 'cloud']) eased[i] += (now[i] - eased[i]) * k; eased.wipe = now.wipe; spin += dt * 9 * eased.fan;
    channels(now).forEach((x, i) => { eased.z[i] += (x - eased.z[i]) * (still ? 1 : 1 - Math.exp(-dt * 11)); if (abs(x - eased.z[i]) < .004) eased.z[i] = x; });
    for (const i in aim) cam[i] += (aim[i] - cam[i]) * (still ? 1 : 1 - Math.exp(-dt * 5));
    // sharp on good screens; softer only if this phone cannot keep up
    if (!still && dt > .034) slow++; else if (slow > 0) slow -= .5; if (slow > 25 && ratio > 1) { ratio = max(1, ratio * .75); slow = 0; }
    const w = Math.round(canvas.clientWidth * ratio), h = Math.round(canvas.clientHeight * ratio); if (!w || !h) return next();
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    draw(R, w, h, { hour: now.hour, cloud: eased.cloud, work: eased.work, wipe: eased.wipe, z: eased.z, age }, cam); opt.onDraw?.(); if (!still) next();
  }
  const next = () => { if (!raf) raf = requestAnimationFrame(frame); };
  const api = {
    open(room) { R?.drop(); R = load(room); age = opt.quick ? 9 : 0; last = 0; next(); },
    set(o) { Object.assign(now, o); next(); },
    look(name, zoom = 3) { const p = name && R.spots[name]; Object.assign(aim, p ? { x: p[0], y: p[1], z: p[2], zoom } : { x: 0, y: 1.05, z: 0, zoom: 1 }); next(); },
    turn(yaw, tilt = aim.tilt) { aim.yaw = yaw; aim.tilt = clamp(tilt, .16, 1.2); next(); },
    project(name) { const p = R?.spots[name]; if (!p || !V) return null; const w = V[3] * p[0] + V[7] * p[1] + V[11] * p[2] + V[15]; return { x: ((V[0] * p[0] + V[4] * p[1] + V[8] * p[2] + V[12]) / w * .5 + .5) * canvas.clientWidth, y: (.5 - (V[1] * p[0] + V[5] * p[1] + V[9] * p[2] + V[13]) / w * .5) * canvas.clientHeight }; },
    picture(room, w, h, s = {}, c = {}) {
      const r = load(room), fb = gl.createFramebuffer(), rb = gl.createRenderbuffer(), db = gl.createRenderbuffer(), fb2 = gl.createFramebuffer(), rb2 = gl.createRenderbuffer(), px = new Uint8ClampedArray(w * h * 4), keep = V;
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, 4, gl.RGBA8, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rb); gl.bindRenderbuffer(gl.RENDERBUFFER, db); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, 4, gl.DEPTH_COMPONENT16, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, db);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb2); gl.bindRenderbuffer(gl.RENDERBUFFER, rb2); gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rb2);
      const st = { ...now, hour: 11, cloud: 0, work: .9, wipe: 1, logger: 0, pose: 0, level: 0, ...s }; draw(r, w, h, { ...st, z: channels(st), age: 99 }, { yaw: .62, tilt: .44, x: 0, y: 1.05, z: 0, zoom: 1, wide: .97, high: .94, ...c }, fb);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fb2); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, fb2); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); [fb, fb2].forEach(x => gl.deleteFramebuffer(x)); [rb, db, rb2].forEach(x => gl.deleteRenderbuffer(x)); r.drop(); V = keep;
      const out = new Uint8ClampedArray(px.length); for (let y = 0; y < h; y++) out.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); const o = new ImageData(out, w, h); o.triangles = r.count / 3; return o;
    },
    get triangles() { return R ? R.count / 3 : 0; }
  };
  const size = () => { ratio = min(2, window.devicePixelRatio || 1); next(); }; size(); new ResizeObserver(size).observe(canvas);
  new IntersectionObserver(e => { seen = e[0].isIntersecting; last = 0; if (seen) next(); }).observe(canvas); document.addEventListener('visibilitychange', () => { last = 0; next(); });
  if (opt.drag !== false) {
    let from = null; canvas.style.touchAction = 'pan-y'; canvas.addEventListener('pointerdown', e => { from = [e.clientX, e.clientY, aim.yaw, aim.tilt]; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', e => { if (from) api.turn(from[2] - (e.clientX - from[0]) * .008, from[3] + (e.clientY - from[1]) * .006); }); for (const k of ['pointerup', 'pointercancel']) canvas.addEventListener(k, () => { from = null; });
  }
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); R = null; opt.onFail?.(); });
  return api;
};
})();
