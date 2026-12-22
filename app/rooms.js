/* The rooms of the simulator lab, built from simple shapes (see room3d.js).
 * Lengths are in metres: x runs left to right, z comes towards the visitor, y is up.
 * To add a room, write one more function here and one more entry in lab-places.js.
 * Things that switch: s 1 at work, 2 resting, 3 people in the room, 4 to 6 the board's levels, 7 the logger, 8 its light. */
(function (root) {
'use strict';
const { sin, cos, PI, min, max } = Math, Q = PI / 2;
const INK = '#1b1216', STEEL = '#c3cfd3', DARK = '#6d7a80', WHITE = '#fffdf8', WOOD = '#b97a43', WOOD2 = '#94592d', CLAY = '#c9693a', YEL = '#f3c03e', ORA = '#ff7a2f', GRN = '#187a44', RED = '#d4392b', BLUE = '#3a96e0', TEAL = '#0d5c4c', MINT = '#a6dcb4', GLOW = '#ff8a1f', HOT = '#ffc04a';
const SKIN = ['#8d5630', '#6f4022', '#a46a3f'];
const range = (n, f) => { for (let i = 0; i < n; i++) f(i, n > 1 ? i / (n - 1) : 0); };

function kit(D) {
  const K = {
    // the slab with its black-and-white kerb, the floor and two walls
    room({ tiles: [a, b], n = 11, m = 9, wall, low, high = 1.15, line = INK, open }) {
      const w = 6.6 / n, d = 5.5 / m; D.box('#5b4a50', 0, -.27, 0, 6.6, .24, 5.5, .01);
      range(15, i => { const c = i % 2 ? INK : WHITE, x = -3.22 + i * .46; D.box(c, x, -.26, 2.84, .46, .3, .18, .03); if (open) D.box(c, x, -.26, -2.84, .46, .3, .18, .03); });
      range(13, i => { const c = i % 2 ? INK : WHITE, z = -2.53 + i * .423; D.box(c, 3.37, -.26, z, .18, .3, .423, .03); if (open) D.box(c, -3.37, -.26, z, .18, .3, .423, .03); });
      D.fx({ t: .1 }, () => { D.face(b, [-3.3, 0, -2.75], [-3.3, 0, 2.75], [3.3, 0, 2.75], [3.3, 0, -2.75]); if (a !== b) range(n, i => range(m, j => { if ((i + j) % 2) { const x = -3.3 + i * w, z = -2.75 + j * d; D.face(a, [x, .003, z], [x, .003, z + d], [x + w, .003, z + d], [x + w, .003, z]); } })); });
      if (open) return;
      D.fx({ t: .18 }, () => {
        for (const [f, l] of [[(c, y, h, o) => D.face(c, [-3.3, y, -2.75 + o], [3.3, y, -2.75 + o], [3.3, y + h, -2.75 + o], [-3.3, y + h, -2.75 + o])], [(c, y, h, o) => D.face(c, [-3.3 + o, y, 2.75], [-3.3 + o, y, -2.75], [-3.3 + o, y + h, -2.75], [-3.3 + o, y + h, 2.75])]]) { f(wall, high, 2.7 - high, 0); f(low, 0, high, 0); f(line, high, .05, .006); f(line, 0, .08, .008); }
        D.box(WHITE, .03, 2.69, -2.81, 6.86, .09, .14, .012); D.box(WHITE, -3.36, 2.69, .03, .14, .09, 5.56, .012); D.box(WHITE, 3.36, 0, -2.81, .14, 2.7, .14, .012); D.box(WHITE, -3.36, 0, 2.81, .14, 2.7, .14, .012);
      });
    },
    // hang things on a wall: x runs along it, z comes out of it
    back: (u, y, f) => D.group(u, y, -2.75, 0, f), left: (u, y, f) => D.group(-3.3, y, u, Q, f),
    tiles(c, w, h, n, m) { range(n + 1, i => D.box(c, -w / 2 + i * w / n, 0, .004, .012, h, .008, .001)); range(m + 1, i => D.box(c, 0, i * h / m, .004, w, .012, .008, .001)); },
    window(w = 1.2, h = .9) { D.box(WHITE, 0, -.05, .02, w + .12, h + .12, .06); D.fx({ e: -1, t: .3 }, () => D.face('#cdeeff', [-w / 2, 0, .056], [w / 2, 0, .056], [w / 2, h, .056], [-w / 2, h, .056])); D.box(WHITE, 0, 0, .06, .045, h, .03, .005); D.box(WHITE, 0, h * .55, .06, w, .04, .03, .005); D.box(WHITE, 0, -.1, .07, w + .24, .05, .16); },
    shelf(w, c = WOOD) { D.box(c, 0, 0, .16, w, .05, .3); for (const x of [-w * .4, w * .4]) D.box(INK, x, -.14, .05, .04, .16, .08, .005); },
    jars(w, n, cs) { range(n, (i, t) => { const x = (t - .5) * w, h = .17 + D.rnd() * .1; D.can(cs[i % cs.length], x, .05, .16, .07, h, .07, 14); D.can(INK, x, .05 + h, .16, .062, .03, .062, 14); }); },
    // the board everyone can read without reading: green circle, yellow triangle, orange square
    board: () => D.group(0, -.12, 0, 0, () => {
      D.box(INK, 0, 0, .03, .92, .82, .05, .03); D.box(WHITE, 0, .04, .045, .84, .74, .05, .02); D.spot('board', 0, .45, .1);
      const show = (s, c, f) => D.fx({ s, e: .35, at: [0, .47, .08], t: .1 }, () => D.tip(0, .47, .075, Q, () => f(c)));
      show(4, '#3fae68', c => D.can(c, 0, 0, 0, .24, .035, .24, 32)); show(5, YEL, c => D.lathe(c, 0, 0, .06, [[0, 0], [.32, 0], [.32, .035], [0, .035]], 3, -Q, 3 * Q)); show(6, ORA, c => D.box(c, 0, 0, 0, .44, .035, .44, .01));
      D.box('#d9d2cc', 0, .1, .072, .5, .035, .01, .002);
    }, 1.25),
    water(x, z, r = 0) { D.thing(x, z, r, () => { for (const [a, b] of [[-.2, -.16], [.2, -.16], [-.2, .16], [.2, .16]]) D.box(WOOD2, a, 0, b, .05, .5, .05); D.box(WOOD, 0, .5, 0, .54, .05, .46); D.fx({ t: .04 }, () => { D.lathe(CLAY, 0, .55, 0, [[0, 0], [.12, .01], [.215, .12], [.225, .2], [.17, .31], [.095, .35], [.09, .38], [.125, .41], [.11, .42], [0, .42]], 24); D.can(WHITE, 0, .965, 0, .115, .025, .115, 16); }); D.can(STEEL, .19, .55, .14, .045, .1, .055, 12); }); },
    bench(x, z, r = 0, w = 1.1, c = WOOD) { D.thing(x, z, r, () => { D.box(c, 0, .4, 0, w, .06, .36); for (const a of [-1, 1]) for (const b of [-.12, .12]) D.box(WOOD2, a * (w / 2 - .1), 0, b, .06, .4, .06); }); },
    table(w, h, d, c = STEEL, leg = DARK) { D.box(c, 0, h - .06, 0, w, .06, d); for (const x of [-1, 1]) for (const z of [-1, 1]) D.box(leg, x * (w / 2 - .06), 0, z * (d / 2 - .06), .055, h - .06, .055); },
    flame(x, y, z, s = 1, c = '#ffb22e') { const a = D.rnd() * 9; D.fx({ e: 1.3, t: 1, k: 1, a, at: [x, y, z] }, () => { D.lathe('#ff6a1c', x, y, z, [[0, 0], [.055 * s, .03 * s], [.05 * s, .1 * s], [.02 * s, .2 * s], [0, .26 * s]], 9); D.lathe(c, x, y, z + .012, [[0, 0], [.035 * s, .03 * s], [.03 * s, .08 * s], [0, .17 * s]], 9); }); },
    burner(x, y, z, s = 1) { D.can(INK, x, y, z, .16 * s, .02, .16 * s, 18); range(7, i => K.flame(x + .1 * s * cos(i / 7 * 2 * PI), y + .02, z + .1 * s * sin(i / 7 * 2 * PI), .55 * s)); for (const a of [0, Q]) D.group(x, y + .1 * s, z, a + .4, () => D.box(INK, 0, 0, 0, .4 * s, .018, .025, .003)); },
    pot(x, y, z, r, h, c = STEEL, food = '#d9822b') { D.fx({ t: .62 }, () => { D.lathe(c, x, y, z, [[0, 0], [r * .92, 0], [r, .03], [r, h], [r + .03, h + .012], [r + .03, h + .026], [r - .015, h + .02], [r - .02, h - .05]], 26); D.can(food, x, y + h - .07, z, r - .015, .02, r - .015, 22); for (const a of [-1, 1]) D.rod(INK, [x + a * (r + .01), y + h * .72, z - .05], [x + a * (r + .01), y + h * .72, z + .05], .018); }); },
    fan(x, z, r) {   // a standing fan. It only turns when it is switched on
      D.thing(x, z, r, () => { D.can(INK, 0, 0, 0, .24, .05, .22); D.rod(DARK, [0, .04, 0], [0, 1.2, 0], .025); D.box(INK, 0, 1.15, -.06, .14, .16, .2, .04); D.spot('fan', 0, 1.6, 0);
        for (const [z, a] of [[.07, .3], [.2, .3]]) D.tip(0, 1.23, z, Q, () => range(3, i => ring(DARK, 0, 0, 0, a * (i + 1) / 3, .008)));
        D.fx({ k: 4, a: 99, at: [0, 1.23, .13] }, () => { D.tip(0, 1.23, .1, Q, () => D.can(YEL, 0, 0, 0, .06, .06, .05, 14)); range(4, i => D.roll(0, 1.23, .13, i * Q, () => D.group(.14, 0, 0, 0, () => D.tip(0, 0, 0, .5, () => D.box(YEL, 0, -.065, 0, .2, .13, .012, .004))))); });
      }); },
    crate(x, z, r, c, f, w = .7, h = .4, d = .5) { D.thing(x, z, r, () => { for (const a of [-1, 1]) { D.box(c, 0, .03, a * (d / 2 - .02), w, h - .03, .035); D.box(c, a * (w / 2 - .02), .03, 0, .035, h - .03, d); } D.box(INK, 0, .02, 0, w - .05, h * .72, d - .05); D.group(0, h * .74, 0, 0, f); }); },
    // the logger on its stand, drawn about twice its real size so that it can be seen
    logger(x, z, r = .62) {
      D.thing(x, z, r, () => D.fx({ s: 7, t: .16 }, () => {
        range(3, i => { const a = i / 3 * 2 * PI + .5; D.rod(DARK, [0, .34, 0], [.4 * cos(a), .03, .4 * sin(a)], .021); D.can(INK, .4 * cos(a), 0, .4 * sin(a), .042, .04, .036, 10); }); D.rod(STEEL, [0, .28, 0], [0, 1.2, 0], .026);
        D.group(0, -.62, 0, 0, () => {
          D.rod(STEEL, [-.3, 1.3, 0], [.3, 1.3, 0], .017);
          D.fx({ t: .5 }, () => { D.rod(STEEL, [-.28, 1.3, 0], [-.28, 1.38, 0], .013); D.ball('#241b1f', -.28, 1.48, 0, .115, 1, 1, 1, 26); });
          for (const a of [0, 2.1, 4.2]) D.rod(STEEL, [.28 + .055 * cos(a), 1.3, .055 * sin(a)], [.28 + .055 * cos(a), 1.62, .055 * sin(a)], .007, .007, 6); range(6, i => D.lathe(WHITE, .28, 1.33 + i * .05, 0, i === 5 ? [[.03, 0], [.115, 0], [.12, .012], [.09, .042], [0, .05]] : [[.04, .012], [.115, 0], [.12, .012], [.085, .04], [.04, .042]], 22));
          D.box('#f4f3ec', 0, .92, .035, .27, .27, .17, .03); D.box('#d8d9d0', 0, .935, .123, .23, .24, .012, .005); D.box(YEL, -.03, 1.0, .131, .13, .07, .006, .002); D.box(INK, 0, .895, .04, .06, .03, .06, .006);
          D.fx({ e: 1.2, s: 8, at: [.075, 1.13, .13], t: .3 }, () => D.ball('#35d46f', .075, 1.13, .13, .021, 1, 1, .7, 12));
          D.spot('ball', -.28, 1.48, 0); D.spot('shield', .28, 1.48, 0); D.spot('box', 0, 1.05, .1);
        }, 1.42); D.spot('logger', 0, 1.8, 0);
      }));
    }
  };
  // one person. L and R say where the hands are; o.sit puts them on a bench
  K.person = (x, z, r, o) => D.thing(x, z, r, () => D.fx({ s: o.s ?? 3, t: .42 }, () => {
    D.fine = o.far ? .6 : 1;   // people at the back are drawn with fewer triangles
    const skin = o.skin || SKIN[0], top = o.top || GRN, legs = o.legs || INK, hair = o.hair || '#231519', w = o.wide || 1, low = o.sit ? -.35 : 0;
    for (const a of [-1, 1]) { const x = .085 * a * w, f = o.sit ? .4 : 0;
      if (o.sit) { D.rod(legs, [x, .49, 0], [x * 1.25, .5, f], .085, .072); D.rod(legs, [x * 1.25, .5, f], [x * 1.25, .1, f + .02], .07, .052); } else D.rod(legs, [x, .84, 0], [x * 1.1, .1, 0], .088, .055);
      D.ball(o.shoe || '#5a2d1a', x * 1.2, .045, f + .045, .062, 1, .72, 1.75, 12); }
    D.group(0, low, 0, 0, () => {
      const long = o.long && !o.sit ? .16 : 0, B = [[0, .74 - long], [.215 + long * .3, .74 - long], [.205, .86], [.17, 1.06], [.178, 1.18], [.19, 1.28], [.165, 1.36], [.07, 1.41], [0, 1.42]];
      D.size(w, 1, .74, () => { D.lathe(top, 0, 0, 0, B, 22); if (o.apron) { D.lathe(o.apron, 0, 0, 0, B.slice(1, 5).map(([a, b]) => [a + .012, b]), 12, .55, PI - .55); D.lathe(o.apron, 0, 0, 0, [[.19, 1.17], [.2, 1.26]], 6, 1.05, PI - 1.05); } if (o.vest) for (const a of [-.35, .35]) D.lathe(o.vest, 0, 0, 0, B.slice(2, 7).map(([a, b]) => [a + .008, b]), 3, Q + a - .13, Q + a + .13); if (o.vest) D.lathe(o.vest, 0, 0, 0, [[.193, .98], [.185, 1.04]], 22); });
      D.rod(skin, [0, 1.36, 0], [0, 1.47, .005], .052); D.ball(skin, 0, 1.555, .008, .118, .92, 1.1, .96);
      D.ball(hair, 0, 1.585, -.022, .122, .98, 1.03, 1.0); for (const a of [-1, 1]) { D.ball(skin, .108 * a, 1.545, 0, .024, .6, 1.1, 1, 8); D.ball(INK, .042 * a, 1.565, .114, .0135, 1, 1.25, .7, 8); D.rod(hair, [.064 * a, 1.6, .105], [.026 * a, 1.605, .116], .0055, .0055, 6); }
      for (const a of [-1, 1]) D.rod('#5a2417', [.034 * a, 1.508, .109], [0, 1.499, .116], .0062, .0062, 6); D.ball(skin, 0, 1.54, .124, .016, 1, 1.2, 1, 8);
      if (o.bun) { D.ball(hair, 0, 1.62, -.15, .06); range(7, i => D.ball(WHITE, .052 * cos(i / 6 * PI), 1.625 + .05 * sin(i / 6 * PI), -.105, .018, 1, 1, 1, 8)); }
      if (o.beard) D.ball(hair, 0, 1.49, .035, .085, .95, .72, .9);
      if (o.hat === 'chef') { D.can(WHITE, 0, 1.63, -.01, .112, .09, .112); D.ball(WHITE, 0, 1.76, -.01, .15, 1, .62, 1); }
      if (o.hat === 'hard') { D.lathe(o.hatc || YEL, 0, 1.6, -.005, [[.15, 0], [.158, .012], [.135, .025], [.125, .08], [.08, .13], [0, .15]], 22); D.box(o.hatc || YEL, 0, 1.6, .13, .16, .016, .09, .006); }
      if (o.hat === 'cap') { D.lathe(o.hatc || BLUE, 0, 1.59, -.012, [[.127, 0], [.128, .05], [.09, .11], [0, .13]], 20); D.box(o.hatc || BLUE, 0, 1.6, .13, .15, .016, .12, .006); }
      if (o.hat === 'scarf') { D.lathe(o.hatc || RED, 0, 1.575, -.02, [[.128, 0], [.13, .05], [.092, .11], [0, .13]], 20); D.ball(o.hatc || RED, 0, 1.5, -.12, .07, 1, 1.5, .5); }
      if (o.hat === 'turban') range(3, i => ring(o.hatc || ORA, 0, 1.62 + i * .035, -.015, .115 - i * .018, .036));
      if (o.visor) D.fx({ t: .3 }, () => D.lathe('#9fd3ea', 0, 1.5, .02, [[.15, 0], [.158, .17]], 12, .5, PI - .5));
      const arm = (a, h) => { const S = [.185 * a * w, 1.3, 0], E = [(S[0] + h[0]) / 2 + .075 * a, (S[1] + h[1]) / 2 - .075, (S[2] + h[2]) / 2 - .035], M = S.map((s, i) => s + (E[i] - s) * .8), s = o.sleeve || top; D.rod(s, S, M, .056, .047); D.rod(skin, M, E, .037, .037); D.rod(o.glove ? '#c98a4b' : skin, E, h, o.glove ? .05 : .037, o.glove ? .045 : .03); D.ball(o.glove ? '#c98a4b' : skin, h[0], h[1], h[2], .043, 1, 1, 1, 10); };
      const act = o.move ? { k: 6, a: o.move } : {}; D.fx(act, () => { arm(1, o.R || [.24, .86, .06]); arm(-1, o.L || [-.24, .86, .06]); D.fine = 1; o.hold?.(); });
    });
  }));
  const ring = K.ring = (c, x, y, z, R, r, k = 22, j = 7) => D.lathe(c, x, y, z, Array.from({ length: j + 1 }, (_, i) => [R + r * cos(i / j * 2 * PI), r * sin(i / j * 2 * PI)]), k);
  // someone resting on a bench beside the water pot
  K.rest = (x, z, r, o) => { K.bench(x, z, r, .95); K.person(x, z, r, { ...o, s: 2, sit: 1, apron: 0, move: 0, visor: 0, glove: 0, R: [.1, 1.36, .2], L: [-.13, .92, .3], hold: () => D.can(STEEL, .1, 1.33, .25, .034, .1, .042, 12) }); };
  return K;
}

const rooms = {
  garment(D) {
    const K = kit(D), cloth = ['#ff7a2f', '#3a96e0', '#f3c03e', '#d95c8a', '#2f9d6a', '#fffdf8'], CREAM = '#f7f5ee';
    K.room({ tiles: ['#f2e9da', '#e5d8c3'], wall: '#fff0d2', low: '#0d5c4c', high: .95, line: YEL });
    // the tin roof, cut away so that we can look in
    D.fx({ t: .95 }, () => range(34, i => D.rod(i % 2 ? '#aebdc3' : '#dfe7ea', [-3.25 + i * .197, 3.02, -2.86], [-3.25 + i * .197, 2.78, -2.0], .118, .118, 8)));
    D.box(DARK, 0, 2.6, -2.05, 6.7, .1, .07); for (const x of [-2.1, .6]) { for (const a of [-.55, .55]) D.rod(INK, [x + a, 2.6, -2.05], [x + a, 2.3, -1.3], .008, .008, 5); D.fx({ e: 1.1 }, () => D.box('#fff6cf', x, 2.25, -1.3, 1.5, .05, .09, .015)); D.box(CREAM, x, 2.29, -1.3, 1.54, .04, .14, .01); }
    // thread on the shelf, and the window
    K.back(-1.5, 1.42, () => { K.shelf(3.0); range(13, i => D.lathe(cloth[i % 6], -1.35 + i * .225, .05, .16, [[0, 0], [.085, 0], [.04, .23], [.02, .23], [.02, .26], [0, .26]], 12)); });
    K.back(1.05, 1.15, () => K.window(1.15, .72));
    // two rows of sewing machines
    const sew = (x, z, c, a, o) => {
      D.thing(x, z, 0, () => {
        K.table(1.02, .74, .6, '#e6c79a', DARK); D.box(DARK, .3, .1, 0, .3, .03, .3);
        D.box(CREAM, .02, .74, -.03, .58, .05, .2, .02); D.box(CREAM, .24, .78, -.03, .13, .3, .15, .04); D.box(CREAM, .02, .98, -.03, .56, .13, .14, .05); D.box(CREAM, -.21, .87, -.03, .11, .16, .13, .035); D.box(c, .02, 1.015, .042, .4, .05, .008, .003);
        D.fx({ k: 7, a }, () => D.rod(DARK, [-.21, .88, -.03], [-.21, .77, -.03], .012, .012, 6)); D.fx({ k: 3, a: 20 + a, at: [.33, 1.0, -.03], t: .3 }, () => D.roll(.31, 1.0, -.03, -Q, () => D.can(INK, 0, 0, 0, .085, .045, .085, 16)));
        D.can(c, .12, 1.11, -.03, .036, .1, .03, 10); D.rod(INK, [.12, 1.11, -.03], [.12, 1.25, -.03], .006, .006, 5); D.box(c, -.26, .745, .12, .46, .028, .34, .012); D.box(c, -.26, .46, .305, .46, .31, .022, .01);
      });
      D.thing(x - .1, z - .56, 0, () => D.fx({ s: 3 }, () => { D.can(WOOD, 0, .4, 0, .17, .05, .17, 16); for (const b of [-1, 1]) for (const e of [-1, 1]) D.rod(WOOD2, [.1 * b, .4, .1 * e], [.13 * b, 0, .13 * e], .016, .016, 5); }));
      K.person(x - .1, z - .56, 0, { sit: 1, far: 1, move: a, R: [.14, 1.13, .5], L: [-.2, 1.13, .52], ...o });
    };
    const team = [{ top: BLUE, bun: 1, skin: SKIN[2] }, { top: YEL, bun: 1, skin: SKIN[0] }, { top: '#7a4fa3', beard: 1, skin: SKIN[1] }, { top: '#2f9d6a', bun: 1, skin: SKIN[0] }, { top: WHITE, hat: 'cap', hatc: ORA, skin: SKIN[1] }, { top: RED, bun: 1, skin: SKIN[2] }];
    range(6, i => sew(-1.85 + (i % 3) * 1.2, i < 3 ? -1.35 : .3, cloth[(i * 2 + 1) % 6], i % 3 + 1 + (i > 2) * .4, team[i]));
    // steam irons. The heaviest and hottest job in the room
    const lakshmi = { top: '#d95c8a', apron: WHITE, bun: 1, long: 1, skin: SKIN[0] };
    D.rod(STEEL, [1.6, 2.35, -2.5], [1.6, 2.35, 1.0], .035); D.rod(STEEL, [1.6, 0, -2.5], [1.6, 2.35, -2.5], .035);
    for (const [z, c, a] of [[-1.15, 5, 2], [.55, 2, 1]]) {
      D.thing(2.35, z, 0, () => { K.table(1.35, .82, .68, DARK, INK); D.fx({ t: .75 }, () => { D.box('#fff7e8', 0, .82, 0, 1.38, .07, .72, .03); D.box(cloth[c], -.1, .89, .04, .95, .022, .5, .01); D.box(cloth[c], -.1, .89, -.24, .3, .024, .12, .01); }); D.box(cloth[c], .5, .55, .1, .36, .2, .4, .03); range(4, i => D.box(cloth[(i + c) % 6], .5, .89 + i * .05, -.12, .3, .046, .26, .018)); D.steam(-.2, .98, .15, 1.25); D.steam(.12, .98, .1, 1); D.fire(-.1, 1.0, .1, .42); });
      D.rod(INK, [1.6, 2.35, z], [2.0, 1.62, z - .2], .012, .012, 6);
      K.person(2.3, z - .68, 0, { ...(a === 1 ? lakshmi : { top: '#41525e', apron: '#e7c98f', skin: SKIN[1], legs: '#3b4a57', wide: 1.08, far: 1 }), s: a === 1 ? 1 : 3, move: a, R: [.12, 1.06, .56], L: [-.26, .98, .5], hold: () => D.fx({ t: 1 }, () => { D.lathe(STEEL, .1, .94, .62, [[0, 0], [.105, 0], [.105, .025], [0, .03]], 3, Q, Q + 2 * PI); D.box(a === 1 ? RED : BLUE, .1, .965, .6, .11, .06, .17, .03); D.rod(INK, [.1, 1.07, .52], [.1, 1.07, .68], .018); D.rod(INK, [.1, 1.07, .53], [.1, 1.0, .53], .014); D.rod(INK, [.1, 1.07, .55], [-.3, 1.75, .4], .011, .011, 5); }) });
    }
    // cloth rolls in the corner, finished shirts along the wall
    D.thing(2.45, -2.32, 0, () => { for (const x of [-.62, .62]) { D.box(DARK, x, 0, -.2, .05, 1.35, .05); D.box(DARK, x, 0, .2, .05, 1.35, .05); } range(3, j => { D.box(DARK, 0, .16 + j * .42, 0, 1.3, .04, .46, .005); range(2, i => D.roll(.58, .31 + j * .42, -.11 + i * .22, Q, () => { D.can(cloth[(j * 2 + i) % 5], 0, 0, 0, .105, 1.16, .105, 14); D.can('#e6c79a', 0, -.03, 0, .035, 1.22, .035, 8); })); }); });
    D.thing(-3.0, -.95, Q, () => { for (const x of [-1.45, 1.45]) { D.rod(DARK, [x, 0, 0], [x, 1.72, 0], .022); D.box(DARK, x, 0, 0, .06, .05, .4); } D.rod(DARK, [-1.45, 1.72, 0], [1.45, 1.72, 0], .02); range(12, i => { const x = -1.3 + i * .236; D.fx({ k: 5, a: i * .7, at: [x, 1.72, 0] }, () => { D.rod(INK, [x, 1.72, 0], [x, 1.63, 0], .007, .007, 5); D.group(x, 0, 0, Q - .3, () => { D.box(cloth[(i * 2 + 1) % 6], 0, .98, 0, .42, .6, .06, .03); for (const b of [-1, 1]) D.group(b * .23, 1.4, 0, 0, () => D.roll(0, 0, 0, b * .75, () => D.box(cloth[(i * 2 + 1) % 6], 0, -.24, 0, .13, .3, .055, .02))); }); }); }); });
    K.crate(-.75, 1.62, .1, WOOD, () => range(3, i => range(3, j => D.box(cloth[(i + j * 2) % 6], -.2 + i * .2, j * .055, 0, .18, .05, .36, .018))));
    K.left(1.35, 1.45, () => K.board());
    K.water(-2.9, 2.35); K.rest(-2.35, 1.95, .9, lakshmi); K.fan(2.8, 2.05, -2.2); K.logger(.75, 1.95);
  },

  kitchen(D) {
    const K = kit(D);
    K.room({ tiles: ['#f6e7c8', '#e9d2a4'], wall: '#ffd27a', low: '#fffaf0', line: RED });
    K.back(-.95, 1.55, () => { K.shelf(2.1); K.jars(1.8, 8, [WHITE, '#e2572b', YEL, '#7aa83f', '#c9824a']); });
    K.back(-.95, 1.5, () => { D.rod(DARK, [-.9, -.1, .12], [.9, -.1, .12], .012); range(6, i => { const x = -.75 + i * .3; D.rod(DARK, [x, -.12, .13], [x, -.33, .13], .009); i % 2 ? D.tip(x, -.42, .13, Q, () => D.can(INK, 0, 0, 0, .1, .04, .11)) : D.ball(STEEL, x, -.37, .13, .055, 1, .7, .6); }); });
    // the clay oven under its hood
    D.thing(1.35, -2.1, 0, () => { D.box('#e8e4da', 0, 0, 0, 1.15, .95, 1.05); D.lathe(CLAY, 0, .9, 0, [[.42, 0], [.42, .06], [.36, .1], [.27, .1], [.26, .02]], 28); D.fx({ e: 1.4, t: 1 }, () => D.can(GLOW, 0, .9, 0, .27, .03, .27)); range(5, i => K.flame(.13 * cos(i * 1.3), .9, .13 * sin(i * 1.3), .9)); D.fire(0, 1.25, .1, .75); D.fx({ e: .9, t: .9 }, () => D.box(GLOW, 0, .12, .52, .34, .26, .02)); D.box(INK, 0, .1, .515, .42, .32, .02); D.rod(DARK, [.38, .92, .3], [.62, 1.5, .1], .012); D.rod(DARK, [.3, .92, .36], [.5, 1.52, .28], .012); });
    D.group(1.35, 1.78, -2.2, 0, () => { D.size(1.35, 1, 1.05, () => D.lathe('#dfe6e8', 0, 0, 0, [[.72, 0], [.72, .1], [.3, .5], [.3, .92]], 4, PI / 4, 9 * PI / 4)); D.box(DARK, 0, .02, .52, 1.36, .05, .03); });
    // the island with the burners. The cook stands behind it
    D.thing(-1, .1, 0, () => {
      D.box(STEEL, 0, .08, 0, 2.2, .72, .85); D.box('#e9eff0', 0, .8, 0, 2.26, .05, .91); D.box(INK, 0, 0, 0, 2.1, .1, .75); for (const x of [-.55, .55]) { D.box('#dbe4e6', x, .2, .43, .92, .42, .02); D.box(INK, x, .28, .435, .6, .22, .02); D.fx({ e: .8, t: .8 }, () => D.box(GLOW, x, .31, .441, .5, .1, .015)); D.rod(DARK, [x - .36, .68, .47], [x + .36, .68, .47], .015); }
      range(5, i => D.tip(-.8 + i * .4, .765, .45, Q, () => D.can(RED, 0, -.02, 0, .035, .04, .03, 12)));
      for (const [x, z] of [[-.72, .05], [0, .05], [.72, .05]]) K.burner(x, .85, z, 1.05);
      K.pot(-.72, .97, .05, .27, .34, STEEL, '#e8b24a'); D.fx({ t: .7 }, () => { D.lathe('#2f2529', 0, .95, .05, [[0, 0], [.16, .02], [.28, .1], [.33, .19], [.35, .19], [.29, .09], [.3, .15]], 28); D.can('#d8611f', 0, 1.08, .05, .29, .02, .29, 24); range(9, i => D.ball(i % 3 ? '#f4d9a0' : '#4b9a3a', .19 * cos(i * 2.4) * (.4 + i * .07), 1.105, .05 + .19 * sin(i * 2.4) * (.4 + i * .07), .035, 1, .6, 1, 8)); for (const a of [-1, 1]) D.rod('#2f2529', [a * .34, 1.13, 0], [a * .34, 1.13, .1], .02); }); K.pot(.72, .97, .05, .24, .28, '#b8c4c8', '#8f2f1c');
      D.fire(0, 1.0, .15, .55); D.fire(-.72, .95, .25, .3); D.fire(.72, .95, .25, .3); D.steam(-.72, 1.35, .05, 1); D.steam(0, 1.15, .05, 1.1); D.steam(.72, 1.28, .05, .9);
    });
    const asha = { top: GRN, apron: WHITE, bun: 1, long: 1, skin: SKIN[0] };
    K.person(-1, -.62, .16, { ...asha, s: 1, move: 1, R: [.2, 1.18, .5], L: [-.27, .98, .3], hold: () => { D.rod(WOOD2, [.18, 1.32, .44], [.1, 1.02, .66], .013); } });
    // vegetables, the helper and the gas bottles
    D.thing(1.55, .25, 0, () => { K.table(1.5, .84, .7); D.box(WOOD, -.35, .84, .05, .5, .035, .36); range(7, i => D.ball(i % 2 ? '#e2412e' : '#ef6b3a', .24 + (i % 4) * .1, .885, -.14 + (i >> 2) * .13, .05, 1, .9, 1, 10)); range(5, i => D.ball('#4c9b3f', -.48 + i * .07, .9, .05, .035, 1, .8, 1.2, 8)); D.lathe('#dfe7ea', .42, .84, .2, [[0, 0], [.1, 0], [.17, .08], [.155, .08], [.09, .02]], 18); D.ball('#f1ead2', .42, .9, .2, .12, 1, .45, 1); });
    K.person(1.35, -.32, -.06, { top: BLUE, apron: WHITE, hat: 'chef', skin: SKIN[2], legs: '#3b4a57', wide: 1.12, R: [.1, .97, .47], L: [-.18, .95, .44], move: 2, hold: () => { D.box('#dfe7ea', .1, .92, .6, .025, .055, .2, .003); } });
    for (const [x, z] of [[2.75, -1.35], [2.75, -.95]]) D.thing(x, z, 0, () => { D.lathe(RED, 0, 0, 0, [[0, 0], [.15, 0], [.16, .05], [.16, .48], [.1, .6], [.05, .62], [.05, .68], [0, .68]], 20); K.ring(RED, 0, .7, 0, .085, .015, 16, 5); });
    D.thing(2.72, -2.2, 0, () => { D.box('#eef3f4', 0, 0, 0, .95, 1.95, .8, .04); D.box(DARK, 0, 1.18, .405, .9, .015, .01); for (const y of [.7, 1.35]) D.rod(DARK, [-.36, y, .44], [-.36, y + .35, .44], .015); });
    // sink under the window
    K.left(-1.35, 1.35, () => K.window(1.5, .85)); D.thing(-2.93, -1.2, Q, () => { D.box('#e8eef0', 0, 0, 0, 2.2, .82, .66); D.box(STEEL, 0, .82, 0, 2.26, .05, .72); D.box(DARK, -.3, .845, .02, .7, .03, .44); D.rod(STEEL, [-.3, .86, -.26], [-.3, 1.15, -.26], .02); D.rod(STEEL, [-.3, 1.15, -.26], [-.3, 1.12, -.05], .02); range(6, i => D.can(WHITE, .5, .87 + i * .022, 0, .15, .02, .16, 16)); range(3, i => D.can(STEEL, .88, .87 + i * .09, .05, .1, .08, .12, 14)); });
    K.left(.75, 1.45, () => K.board());
    K.water(-2.9, 2.2); K.rest(-2.75, 1.25, Q * .82, asha); K.fan(2.75, 2.0, -2.2); K.logger(.75, 2.0);
  },

  bakery(D) {
    const K = kit(D), loaf = (x, y, z, s = 1, c = '#c97a34') => D.ball(c, x, y, z, .085 * s, 1.35, .8, .85, 10);
    K.room({ tiles: ['#f3ead9', '#e6d8bf'], wall: '#fbe3b4', low: '#c4563a', high: .9, line: WOOD2 });
    // the wood-fired oven
    D.thing(-1.55, -1.9, 0, () => {
      D.box('#b5533a', 0, 0, 0, 2.7, 1.7, 1.6, .05); range(8, i => range(6, j => D.box(j % 2 === i % 2 ? '#c8674b' : '#a5472f', -1.17 + i * .335, .04 + j * .275, .802, .315, .25, .02, .006))); D.lathe('#c0593e', 0, 1.7, -.05, [[1.05, 0], [.95, .22], [.62, .42], [.3, .5]], 26); D.box('#a5472f', 0, 2.1, -.25, .5, .75, .5);
      D.fx({ e: 1.25, t: 1 }, () => { D.box('#ffa733', 0, .74, .815, .86, .4, .03, .01); D.tip(0, 1.14, .8, Q, () => D.lathe('#ffa733', 0, 0, 0, [[0, 0], [.43, 0], [.43, .03], [0, .03]], 24)); }); range(9, i => D.group(.5 * cos(i / 8 * PI), 1.14 + .5 * sin(i / 8 * PI), .83, 0, () => D.roll(0, 0, 0, i / 8 * PI, () => D.box('#7e3322', 0, -.08, 0, .16, .15, .1)))); D.box('#7e3322', 0, .66, .9, 1.25, .08, .28);
      range(6, i => K.flame(-.3 + i * .12, .77, .87, .95 + (i % 3) * .35)); D.fire(0, 1.05, 1.15, 1.35); range(5, i => D.rod(WOOD2, [-1.1 + i * .13, .1 + (i % 2) * .09, .85], [-1.1 + i * .13, .1 + (i % 2) * .09, 1.15], .055, .055, 8));
    });
    const baker = { top: WHITE, apron: '#e7c98f', hat: 'scarf', hatc: '#e2572b', skin: SKIN[1], legs: '#41525e', wide: 1.08 };
    K.person(-.35, -.55, -2.2, { ...baker, s: 1, move: 1, R: [.02, 1.06, .42], L: [-.12, 1.02, .16], hold: () => { D.rod(WOOD, [.1, 1.08, -.45], [-.1, .98, 1.0], .018); D.group(-.13, .965, 1.15, .1, () => { D.box(WOOD, 0, 0, 0, .3, .02, .42, .01); loaf(-.05, .06, -.06); loaf(.05, .06, .09); }); } });
    // trays of bread
    D.thing(-2.85, .3, Q, () => { for (const x of [-.55, .55]) for (const z of [-.24, .24]) D.box(DARK, x, .06, z, .04, 1.75, .04, .005); range(6, i => { D.box(STEEL, 0, .22 + i * .29, 0, 1.12, .025, .52, .005); D.fx({ t: i > 2 ? .55 : .25 }, () => range(12, j => loaf(-.45 + (j % 4) * .3, .3 + i * .29, -.15 + (j / 4 | 0) * .16, 1, ['#d58a3e', '#c4712c', '#e0a050'][(i + j) % 3]))); }); });
    // the kneading table
    D.thing(1.05, .1, 0, () => { K.table(2.1, .84, .85, '#d9a567', WOOD2); D.box('#fff6e2', -.1, .84, .1, .9, .004, .5, .001); D.ball('#f5e3bd', -.1, .9, .12, .15, 1.3, .55, 1); range(8, i => D.ball('#f5e3bd', .45 + (i % 4) * .15, .88, -.18 + (i / 4 | 0) * .17, .06, 1, .75, 1, 12)); D.rod(WOOD, [-.75, .89, .28], [-.35, .89, .32], .035); D.box(STEEL, .68, .84, .3, .56, .03, .2); range(4, i => loaf(.48 + i * .13, .9, .3, .75)); D.can(WHITE, -.8, .84, -.2, .13, .2, .15); });
    K.person(.95, -.52, .05, { top: '#7fc4e8', apron: WHITE, bun: 1, long: 1, skin: SKIN[2], move: 3, R: [.13, .98, .55], L: [-.16, .98, .55] });
    // the mixer
    D.thing(2.5, -1.95, -.25, () => { D.box('#e9eef0', 0, 0, -.1, .75, .22, .95, .04); D.box('#e9eef0', 0, .2, -.42, .4, 1.25, .32, .05); D.box('#e9eef0', 0, 1.35, 0, .5, .34, .95, .08); D.lathe(STEEL, 0, .32, .12, [[0, 0], [.18, 0], [.33, .22], [.35, .5], [.37, .5], [.35, .52], [.33, .45]], 26); D.can('#f7e8c6', 0, .62, .12, .31, .03, .31); D.fx({ k: 3, a: 7, at: [0, 1, .12] }, () => { D.rod(DARK, [0, 1.36, .12], [0, .95, .12], .03); for (const a of [-1, 1]) D.rod(DARK, [0, 1, .12], [a * .2, .66, .12], .02); }); D.box(RED, .26, 1.45, .2, .02, .1, .1); });
    D.thing(2.75, -.35, 0, () => range(3, i => D.group([0, -.02, .06][i], i * .2, [0, .04, -.02][i], i * .2, () => { D.box(['#efe3c8', '#e8d9b8', '#f3e9d2'][i], 0, 0, 0, .62, .2, .42, .08); D.box(RED, 0, .05, .2, .24, .09, .03, .01); })));
    K.back(1.05, 1.4, () => K.window(1.3, .85)); K.left(-1.6, 1.5, () => { K.shelf(1.2); K.jars(.95, 5, [WHITE, YEL, '#c9824a']); }); K.left(1.65, 1.45, () => K.board());
    K.water(-2.9, 2.25); K.rest(-1.6, 2.0, .75, baker); K.fan(2.75, 2.0, -2.2); K.logger(.1, 1.85);
  },

  laundry(D) {
    const K = kit(D), cloth = ['#ffffff', '#cfe8f7', '#f8d98a', '#f5b9a5', '#bfe3c8'];
    K.room({ tiles: ['#ffffff', '#cfe4ee'], wall: '#dff1fa', low: '#8ec9ea', high: 1.0, line: '#2b78bd' });
    range(4, i => D.thing(-2.3 + i * 1.08, -2.3, 0, () => { D.box('#f4f6f6', 0, 0, 0, 1, 1.25, .85, .04); D.box('#2b78bd', 0, 1.05, .43, .94, .14, .015); D.fx({ e: .7 }, () => D.box('#8ff0a8', .32, 1.09, .438, .12, .06, .012, .003)); D.tip(0, .58, .42, Q, () => { D.lathe(STEEL, 0, 0, 0, [[.3, 0], [.38, .02], [.38, .06], [.3, .08], [.29, .03]], 28); D.can('#27465c', 0, -.02, 0, .3, .035, .3, 28); }); D.fx({ k: 4, a: 5 + i, at: [0, .58, .44], t: .4 }, () => range(6, j => D.ball(cloth[(i + j) % 5], .16 * cos(j * 1.05), .58 + .16 * sin(j * 1.05), .455, .095, 1, 1, .3, 9))); }));
    K.back(-.7, 1.62, () => { K.shelf(4.2, WHITE); range(9, i => range(3 + i % 2, j => D.box(cloth[(i + j) % 5], -1.85 + i * .46, .05 + j * .075, .16, .36, .07, .26, .03))); });
    // the boiler in the corner feeds the steam
    D.thing(2.55, -2.05, 0, () => { D.fx({ t: .72 }, () => { D.can('#d4392b', 0, .1, 0, .48, 1.6, .48, 28); D.ball('#d4392b', 0, 1.68, 0, .47, 1, .4, 1); }); D.can(DARK, 0, 0, 0, .52, .12, .52); for (const y of [.5, 1.2]) K.ring(STEEL, 0, y, 0, .485, .02, 28, 5); D.tip(0, 1.05, .47, Q, () => { D.can(WHITE, 0, 0, 0, .1, .04, .1, 16); }); D.fx({ t: .8 }, () => { D.rod(STEEL, [0, 1.8, 0], [0, 2.45, 0], .045); D.rod(STEEL, [0, 2.42, 0], [-4.2, 2.42, 0], .045); }); D.fire(0, .8, .6, .28); D.fx({ e: .9, t: 1 }, () => D.box(GLOW, 0, .22, .5, .3, .16, .03)); });
    // two steam presses
    for (const [x, a] of [[-1.35, .2], [.75, .65]]) D.thing(x, -.1, 0, () => { K.table(1.35, .8, .72, '#e9eef0'); D.box('#8ec9ea', 0, .8, 0, 1.2, .06, .6, .03); D.box(cloth[a > .5 ? 2 : 0], .05, .86, .04, 1.0, .02, .5, .008); D.box(DARK, 0, .8, -.42, .3, .85, .14); D.fx({ k: 7, a, t: .8 }, () => { D.box('#f4f6f6', 0, 1.12, .02, 1.2, .12, .6, .05); D.box('#2b78bd', 0, 1.24, -.1, .5, .12, .5, .04); D.rod(DARK, [-.35, 1.2, .38], [.35, 1.2, .38], .02); }); D.steam(-.4, .9, .25, 1.1); D.steam(.4, .9, .25, 1.1); D.fire(0, 1, .3, .12); });
    const a = { top: '#2b78bd', apron: '#ffffff', hat: 'cap', hatc: '#2b78bd', skin: SKIN[2] };
    K.person(-1.35, -.92, .05, { ...a, s: 1, move: 1, R: [.3, 1.24, .44], L: [-.3, 1.24, .44] }); K.person(.75, -.92, .05, { top: ORA, bun: 1, long: 1, skin: SKIN[0], move: 2, R: [.28, 1.2, .46], L: [-.28, 1.18, .44] });
    // shirts on a rail
    D.thing(-2.75, .1, Q, () => { for (const x of [-1.25, 1.25]) { D.rod(DARK, [x, 0, 0], [x, 1.75, 0], .022); D.box(DARK, x, 0, 0, .06, .05, .5); } D.rod(DARK, [-1.25, 1.75, 0], [1.25, 1.75, 0], .02); range(9, i => { const x = -1.05 + i * .26; D.fx({ k: 5, a: i * .7, at: [x, 1.75, 0] }, () => { D.rod(INK, [x, 1.75, 0], [x, 1.66, 0], .007, .007, 6); D.group(x, 0, 0, Q - .3, () => { D.box(cloth[i % 5], 0, 1.0, 0, .46, .6, .07, .03); for (const b of [-1, 1]) D.group(b * .25, 1.42, 0, 0, () => D.roll(0, 0, 0, b * .75, () => D.box(cloth[i % 5], 0, -.12, 0, .22, .17, .065, .025))); }); }); }); });
    // carts of linen
    for (const [x, z, r, i] of [[2.45, .15, .1, 0], [2.0, -1.35, 0, 1]]) D.thing(x, z, r, () => { D.box(i ? YEL : '#2b78bd', 0, .16, 0, .95, .52, .62, .05); range(4, j => D.ball(INK, j & 1 ? .38 : -.38, .07, j & 2 ? .22 : -.22, .07, .5, 1, 1, 10)); range(7, j => D.ball(cloth[(j + i) % 5], -.3 + (j % 4) * .2, .7, -.13 + (j >> 2) * .24, .17, 1, .6, .9, 10)); });
    K.left(-1.7, 1.45, () => K.window(1.3, .85)); K.left(1.9, 1.45, () => K.board());
    K.water(-2.9, 2.3); K.rest(-1.75, 1.95, .7, a); K.fan(2.75, 2.05, -2.2); K.logger(.15, 1.75);
  },

  textile(D) {
    const K = kit(D), yarn = ['#e2572b', '#f3c03e', '#3a96e0', '#ffffff', '#187a44', '#f08aa5'];
    K.room({ tiles: ['#d9d3c8', '#d9d3c8'], wall: '#f6efe2', low: '#a6dcb4', high: 1.1, line: GRN });
    range(4, i => K.left(-1.9 + i * 1.2, 1.55, () => K.window(.85, .7)));
    // two spinning frames: thread comes down from the coloured cones to the turning bobbins
    const frame = (z, n, w) => D.thing(.35, z, 0, () => {
      D.fx({ t: .72 }, () => { for (const e of [-1, 1]) D.box(TEAL, e * (w / 2 + .12), 0, 0, .3, 1.35, .72, .04); }); D.box('#e8ecea', 0, .32, 0, w, .12, .5); D.fx({ t: .6 }, () => D.box(TEAL, 0, .05, 0, w, .22, .36)); D.box('#e8ecea', 0, 1.0, .02, w, .05, .2); D.box(YEL, -w / 2 - .12, .9, .37, .16, .1, .02); D.fx({ e: .9 }, () => D.box('#5fe08c', -w / 2 - .12, 1.08, .37, .06, .06, .02, .003));
      for (const x of [-w / 2 + .1, w / 2 - .1]) D.rod(DARK, [x, 1.0, -.05], [x, 1.72, -.05], .02); D.rod(DARK, [-w / 2 + .1, 1.72, -.05], [w / 2 - .1, 1.72, -.05], .018); D.rod(DARK, [-w / 2 + .1, 1.42, -.05], [w / 2 - .1, 1.42, -.05], .014);
      range(n, (i, t) => { const x = (t - .5) * (w - .4), c = yarn[(i / 3 | 0) % 6]; D.lathe(c, x, 1.48, -.05, [[0, 0], [.085, .01], [.035, .2], [0, .2]], 11); D.rod(c, [x, 1.5, .03], [x, 1.04, .13], .006, .006, 4); D.rod(c, [x, 1.0, .14], [x, .74, .2], .005, .005, 4); D.fx({ k: 3, a: 14, at: [x, .5, .2], t: .3 }, () => { D.lathe(c, x, .46, .2, [[0, 0], [.055, 0], [.06, .05], [.045, .24], [.018, .3], [.012, .36], [0, .36]], 9); D.box(WHITE, x + .052, .54, .2, .01, .12, .014, .002); }); });
    });
    frame(-1.75, 17, 4.5); frame(.25, 15, 4.0);
    // ducts that keep the air damp, so that the thread does not break
    D.group(.3, 2.28, -1, 0, () => D.fx({ t: .1 }, () => { D.rod('#dfe6e8', [-3.3, 0, 0], [2.7, 0, 0], .17, .17, 20); range(6, i => D.box(DARK, -2.7 + i, -.21, 0, .24, .06, .2)); }));
    range(4, i => D.steam(-1.9 + i * 1.45, 1.35, -.75, .9));
    const a = { top: '#f08a3c', long: 1, bun: 1, skin: SKIN[0], legs: '#6b2f49' };
    K.person(-.3, -.75, .1, { ...a, s: 1, move: 1, R: [.2, 1.14, .46], L: [-.24, 1.05, .4] }); K.person(1.7, -.75, -.1, { top: '#6fa9d6', skin: SKIN[1], legs: '#36454f', hat: 'cap', hatc: '#36454f', move: 2, R: [.22, 1.15, .44], L: [-.2, 1.2, .42] });
    // a trolley of finished cones
    D.thing(1.6, 1.5, -.15, () => { D.box(DARK, 0, .16, 0, 1.0, .05, .6); range(4, j => D.ball(INK, j & 1 ? .4 : -.4, .07, j & 2 ? .22 : -.22, .07, .5, 1, 1, 10)); D.rod(DARK, [.5, .2, -.25], [.5, .95, -.25], .018); D.rod(DARK, [.5, .2, .25], [.5, .95, .25], .018); D.rod(DARK, [.5, .95, -.25], [.5, .95, .25], .018); range(12, i => D.lathe(yarn[i % 6], -.36 + (i % 4) * .23, .21, -.18 + (i / 4 | 0) * .19, [[0, 0], [.095, 0], [.1, .02], [.05, .27], [.02, .3], [0, .3]], 14)); });
    range(3, i => D.thing(-2.75, -1.6 + i * .62, 0, () => D.lathe(yarn[i], 0, .0, 0, [[0, 0], [.24, 0], [.25, .04], [.25, .75], [.23, .78], [0, .74]], 20)));
    K.back(2.35, 1.4, () => K.board()); K.water(-2.9, 2.25); K.rest(-1.7, 2.0, .75, a); K.fan(2.85, 1.95, -2.2); K.logger(.1, 1.85);
  },

  autoparts(D) {
    const K = kit(D);
    K.room({ tiles: ['#c9ced0', '#c9ced0'], wall: '#e9eef0', low: '#f3c03e', high: .55, line: INK });
    D.fx({ t: .1 }, () => { for (const z of [1.02, -.98]) D.face(YEL, [-3.1, .004, z], [-3.1, .004, z + .08], [3.1, .004, z + .08], [3.1, .004, z]); });
    // presses at the back
    for (const [x, a, c] of [[-.35, .1, BLUE], [1.25, .55, BLUE]]) D.thing(x, -2.05, 0, () => { D.box(c, 0, 0, 0, 1.15, .72, .95, .04); for (const b of [-.45, .45]) D.box(c, b, .7, -.15, .24, 1.15, .62, .03); D.box(c, 0, 1.75, -.12, 1.2, .5, .75, .05); range(7, i => D.group(-.45 + i * .15, .6, .48, 0, () => D.roll(0, 0, 0, .5, () => D.box(i % 2 ? YEL : INK, 0, 0, 0, .075, .12, .01, .001)))); D.fx({ k: 7, a, t: .5 }, () => { D.rod(STEEL, [0, 1.8, .02], [0, 1.25, .02], .07); D.box(DARK, 0, 1.05, .02, .62, .2, .5, .03); }); D.fx({ t: .72 }, () => D.can('#d98b4a', 0, .72, .08, .16, .06, .16)); D.fx({ e: 1 }, () => D.ball(RED, .5, 2.3, .1, .045)); });
    // the furnace that hardens the steel
    D.thing(-2.35, -1.85, 0, () => { D.box('#8b8f8f', 0, 0, 0, 1.6, 1.95, 1.35, .05); D.box('#6f7474', 0, 1.95, 0, 1.0, .25, .8); D.box('#5d6262', 0, .55, .68, 1.12, .98, .06); D.fx({ e: 1.35, t: 1 }, () => D.box('#ff9a2a', 0, .64, .712, .84, .62, .02, .005)); range(3, i => D.fx({ e: .9, t: 1 }, () => D.can('#ffd27a', -.25 + i * .25, .66, .74, .08, .22, .08, 12))); D.box('#7d8282', 0, 1.3, .74, 1.0, .22, .06); D.fire(0, .95, 1.0, 1.05); D.rod(DARK, [.5, 2.2, 0], [.5, 2.7, 0], .1); D.box(YEL, .62, 1.35, .7, .16, .24, .05); });
    // parts travel along the belt in front of the workers
    D.thing(.15, .2, 0, () => { D.box(DARK, 0, .68, 0, 5.2, .1, .72); D.box(INK, 0, .775, 0, 5.2, .02, .58, .005); for (const z of [-.33, .33]) D.box(YEL, 0, .72, z, 5.2, .1, .05); range(5, i => { D.box(DARK, -2.3 + i * 1.15, 0, -.25, .07, .7, .07); D.box(DARK, -2.3 + i * 1.15, 0, .25, .07, .7, .07); });
      range(9, i => { const x = -2.4 + i * .5333; D.fx({ k: 8, a: 4.8, at: [-2.4, .8, 0], t: .72 - i * .06 }, () => { if (i % 3 === 0) { D.can('#aeb9bd', x, .795, 0, .15, .07, .15, 20); D.can(DARK, x, .865, 0, .06, .02, .06, 12); range(10, j => D.group(x, .8, 0, j * .628, () => D.box('#aeb9bd', .165, 0, 0, .06, .055, .05, .006))); } else if (i % 3 === 1) { D.can('#c9d2d5', x, .795, 0, .1, .17, .1, 18); K.ring(DARK, x, .92, 0, .1, .008, 18, 4); K.ring(DARK, x, .885, 0, .1, .008, 18, 4); } else { D.box('#d08a4a', x, .795, 0, .26, .07, .1, .02); D.can('#d08a4a', x - .13, .795, 0, .08, .08, .08, 14); D.can('#d08a4a', x + .13, .795, 0, .06, .08, .06, 14); } }); }); });
    const a = { top: '#48637a', vest: YEL, hat: 'hard', skin: SKIN[1], legs: '#33424c', glove: 1, wide: 1.06 };
    K.person(-1.15, -.45, .06, { ...a, s: 1, move: 1, R: [.2, .98, .48], L: [-.2, .96, .46] }); K.person(.95, -.45, -.02, { ...a, top: '#d06a35', hatc: WHITE, skin: SKIN[2], move: 2.4, R: [.19, .98, .48], L: [-.2, 1.02, .42], beard: 1 });
    // crates of finished parts and the tool wall
    for (const [x, z, r, c] of [[1.75, 1.55, .1, '#3a7fbf'], [2.6, -1.0, 0, '#c4563a']]) K.crate(x, z, r, c, () => range(9, i => { const x = -.22 + (i % 3) * .22, z = -.14 + (i / 3 | 0) * .14; D.can('#aeb9bd', x, 0, z, .085, .12, .085, 12); }), .85, .5, .62);
    K.back(2.55, 1.35, () => { D.box('#3b4a52', 0, 0, .02, 1.1, .8, .04); range(6, i => D.rod([RED, STEEL, YEL][i % 3], [-.42 + i * .17, .2, .06], [-.42 + i * .17, .62 - (i % 2) * .12, .06], .018)); });
    K.left(-.35, 1.35, () => K.window(1.4, .85)); K.left(1.55, 1.4, () => K.board());
    K.water(-2.9, 2.3); K.rest(-1.75, 1.95, .7, a); K.fan(2.8, 2.05, -2.2); K.logger(.35, 1.85);
  },

  diecast(D) {
    const K = kit(D), cast = (x, y, z, t) => D.fx(t > .5 ? { e: t, t } : { t: .25 + t }, () => { const c = t > .8 ? '#ffb347' : t > .5 ? '#f0702a' : t > .3 ? '#b8786a' : '#b4bdc1'; D.can(c, x, y, z, .13, .06, .13, 16); D.can(c, x, y + .05, z, .055, .08, .05, 12); });
    K.room({ tiles: ['#b9b2ac', '#aaa39d'], n: 7, m: 6, wall: '#efe4d6', low: '#7f8c92', high: .9, line: INK });
    // the melting pot
    D.thing(-1.75, -1.55, 0, () => { D.lathe('#8d8079', 0, 0, 0, [[0, 0], [.9, 0], [.92, .06], [.92, .9], [.86, 1.0], [.62, 1.02], [.56, .94], [.56, .8]], 34); for (const y of [.25, .65]) K.ring('#5f5550', 0, y, 0, .925, .035, 34, 6); D.fx({ e: 1.45, t: 1 }, () => D.can('#ffb02e', 0, .84, 0, .56, .05, .56, 30)); D.fx({ e: .6, t: 1 }, () => range(5, i => D.ball('#ff7a1f', .3 * cos(i * 2.5), .89, .3 * sin(i * 2.5), .1, 1.4, .1, 1, 10))); range(8, i => K.flame(.6 * cos(i * .785 + .3), 1.0, .6 * sin(i * .785 + .3), .85)); D.fire(0, 1.45, .3, 1.25); D.fx({ e: 1, t: 1 }, () => D.tip(0, .42, .92, Q, () => D.can(GLOW, 0, -.02, 0, .13, .04, .13, 18))); D.steam(0, 1.3, 0, 1.2); });
    D.group(-1.75, 1.75, -1.75, 0, () => { D.lathe('#9aa5a9', 0, 0, 0, [[.95, 0], [.95, .08], [.3, .5], [.26, .95]], 28); });
    // the casting machine
    D.thing(.95, -1.75, 0, () => { D.box('#2f7f6a', 0, 0, 0, 2.0, .62, 1.15, .05); for (const x of [-.8, .8]) for (const z of [-.38, .38]) D.rod(STEEL, [x, .6, z], [x, 2.0, z], .055); D.box('#2f7f6a', 0, 1.95, 0, 2.05, .3, 1.1, .05); D.box(DARK, 0, .62, 0, 1.0, .2, .8, .03); D.fx({ e: 1.2, t: 1 }, () => D.can('#ff9a2a', 0, .8, 0, .26, .04, .26)); D.fx({ k: 7, a: .3, t: .55 }, () => { D.box(DARK, 0, 1.28, 0, 1.9, .22, .95, .03); D.box('#89959a', 0, 1.06, 0, .9, .24, .7, .03); D.rod(STEEL, [0, 1.5, 0], [0, 2.1, 0], .11); }); D.box(YEL, .84, .2, .585, .24, .3, .02); D.fx({ e: 1 }, () => D.ball(ORA, .8, 2.32, .3, .05)); D.fire(0, 1, .7, .45); range(8, i => D.group(-.9 + i * .1, .5, .583, 0, () => D.box(i % 2 ? YEL : INK, 0, 0, 0, .1, .07, .01, .001))); });
    const a = { top: '#7a5b45', apron: '#d8a04f', hat: 'hard', hatc: WHITE, visor: 1, glove: 1, skin: SKIN[1], legs: '#3a3f44', wide: 1.08 };
    // pouring with a long ladle
    K.person(-.5, -.55, -2.05, { ...a, s: 1, move: 1, R: [.05, 1.02, .42], L: [-.14, 1.0, .16], hold: () => { D.rod(DARK, [.12, 1.06, -.25], [-.06, .96, .95], .016); D.fx({ t: 1 }, () => { D.lathe('#4a4446', -.07, .84, 1.06, [[0, 0], [.09, 0], [.13, .13], [.115, .13]], 18); D.fx({ e: 1.4 }, () => D.can('#ffc04a', -.07, .93, 1.06, .115, .025, .115, 18)); }); } });
    // castings cool down along the table
    D.thing(.8, .3, 0, () => { K.table(3.0, .8, .7, '#7d888c'); range(12, i => cast(-1.25 + (i % 6) * .5, .8, i < 6 ? -.16 : .17, 1 - (i % 6) / 5 * 1.0)); D.fire(-1.1, 1.05, .1, .3); });
    K.person(1.35, -.28, .02, { ...a, top: '#48637a', apron: 0, vest: ORA, hatc: YEL, visor: 0, skin: SKIN[2], move: 2, R: [.18, .98, .46], L: [-.2, .97, .46] });
    range(5, i => D.thing(2.75, -.3, 0, () => D.group(0, i * .11, 0, i % 2 * Q, () => range(3, j => D.box('#cfd8db', 0, 0, -.2 + j * .2, .6, .09, .14, .02)))));
    K.left(.35, 1.4, () => K.window(1.3, .85)); K.left(1.85, 1.4, () => K.board());
    K.water(-2.9, 2.3); K.rest(-1.7, 1.95, .7, a); K.fan(2.75, 1.95, -2.2); K.logger(.1, 1.8);
  },

  glass(D) {
    const K = kit(D), gems = ['#1fa7a0', '#e2572b', '#3a7fdb', '#e0a51e', '#2f9e57', '#d8437a'];
    const vase = (c, x, y, z, s, p) => D.fx({ e: .28 }, () => D.lathe(c, x, y, z, p.map(([a, b]) => [a * s, b * s]), 18)), shapes = [[[0, 0], [.1, 0], [.13, .1], [.11, .22], [.04, .32], [.04, .44], [.06, .46], [.045, .46], [.03, .4]], [[0, 0], [.07, 0], [.09, .06], [.05, .16], [.09, .32], [.12, .4], [.1, .4], [.04, .2]], [[0, 0], [.12, 0], [.16, .1], [.16, .16], [.1, .26], [.12, .3], [.1, .3], [.08, .24]]];
    K.room({ tiles: ['#d8b48c', '#caa379'], n: 9, m: 7, wall: '#f8d9b0', low: '#b5533a', high: .8, line: '#7e3322' });
    // the dome furnace with its working holes
    D.thing(-1.35, -1.45, .3, () => {
      D.lathe('#a5472f', 0, 0, 0, [[0, 0], [1.3, 0], [1.3, .5], [1.24, .56]], 40); D.lathe('#c9693a', 0, .55, 0, [[1.2, 0], [1.2, .55], [1.08, .95], [.75, 1.28], [.34, 1.42]], 40); D.lathe('#a5472f', 0, 1.95, 0, [[.36, 0], [.3, .1], [.27, .75], [.32, .78]], 24); range(18, i => D.group(0, .2, 0, i * .349, () => D.box('#c0593e', 0, 0, 1.29, .34, .16, .04, .01)));
      range(4, i => D.group(0, 1.02, 0, -.95 + i * .62, () => { D.tip(0, 0, 1.2, Q, () => { D.lathe('#7e3322', 0, 0, 0, [[.2, -.06], [.28, -.02], [.28, .05], [.2, .06], [.19, 0]], 22); D.fx({ e: 1.5, t: 1 }, () => D.can('#ffc04a', 0, -.05, 0, .2, .04, .2, 20)); }); K.flame(0, -.12, 1.22, .9); K.flame(.07, -.13, 1.22, .7); }));
      D.fire(.2, 1.1, 1.75, 1.25); D.fire(-.9, 1.1, 1.3, .6); D.fire(1.35, 1.1, .9, .7);
    });
    const a = { top: '#f1e6d0', hat: 'turban', hatc: '#e2572b', skin: SKIN[1], legs: '#6e5a48' };
    // blowing a bubble of hot glass
    K.person(.55, -.75, 1.15, { ...a, s: 1, move: 1, R: [.06, 1.36, .32], L: [-.04, 1.22, .62], hold: () => { D.rod(DARK, [0, 1.49, .15], [0, 1.08, 1.05], .013); D.fx({ e: 1.25, t: 1 }, () => { D.ball('#ff9a2a', 0, 1.0, 1.18, .15, 1, 1.12, 1); D.ball('#ffd98a', .03, 1.05, 1.24, .08); }); } });
    D.group(1.7, 0, -.2, 0, () => D.fire(0, 1.05, 0, .3));
    // cooling racks full of colour
    D.thing(1.9, -2.2, 0, () => { for (const x of [-1.05, 1.05]) D.box(WOOD2, x, 0, 0, .07, 1.9, .5); range(4, i => { D.box(WOOD, 0, .25 + i * .5, 0, 2.1, .05, .48); D.fx({ t: .5 - i * .1 }, () => range(6, j => vase(gems[(i * 2 + j) % 6], -.85 + j * .34, .3 + i * .5, .02, .85, shapes[(i + j) % 3]))); }); });
    // bangles, as in Firozabad
    D.thing(1.75, .55, -.06, () => { K.table(1.7, .8, .8, WOOD, WOOD2); range(9, i => range(5, j => D.fx({ e: .25 }, () => K.ring(gems[(i + (j >> 1)) % 6], -.62 + (i % 5) * .3, .82 + j * .032, i < 5 ? -.2 : .14, .1, .016, 18, 5)))); vase(gems[0], .62, .8, .16, .9, shapes[0]); });
    K.person(1.75, -.1, .02, { top: '#d8437a', bun: 1, long: 1, skin: SKIN[2], legs: '#4d2238', move: 2, R: [.17, 1.0, .46], L: [-.2, .96, .42] });
    K.crate(1.75, 1.6, .15, WOOD, () => range(8, i => D.ball(gems[i % 6], -.2 + (i % 4) * .14, .02, -.1 + (i >> 2) * .2, .08, 1, .8, 1, 9)), .75, .38, .52); D.thing(-2.85, -.1, 0, () => { range(6, i => D.rod(WOOD2, [-.2 + (i % 3) * .2, .08 + (i / 3 | 0) * .15, -.5], [-.2 + (i % 3) * .2, .08 + (i / 3 | 0) * .15, .5], .075, .07, 9)); });
    K.left(1.0, 1.35, () => K.board()); K.left(2.15, 1.4, () => K.window(.8, .85));
    K.water(-2.9, 2.3); K.rest(-1.75, 1.95, .7, a); K.fan(2.8, 2.0, -2.2); K.logger(.25, 1.75);
  },

  construction(D) {
    const K = kit(D), pole = '#d9a441';
    D.outdoors(); K.room({ tiles: ['#e3bf87', '#e3bf87'], open: 1 }); D.fx({ t: .4 }, () => range(16, i => D.ball(i % 2 ? '#c9a066' : '#b9b7b0', -2.9 + D.rnd() * 5.8, .01, 1 + D.rnd() * 1.5, .03 + D.rnd() * .03, 1.3, .6, 1, 7)));
    // the unfinished frame
    const slab = (y, w, d) => D.box('#b9b7b0', 0, y, 0, w, .18, d, .02);
    D.thing(-1.45, -1.55, 0, () => { D.fx({ t: .5 }, () => { for (const x of [-1.45, 1.35]) for (const z of [-.85, .85]) { D.box('#c4c1b9', x, 0, z, .26, 1.95, .26, .015); D.box('#c4c1b9', x, 2.1, z, .26, .35, .26, .015); for (const [a, b] of [[-.07, -.07], [.07, -.07], [-.07, .07], [.07, .07]]) D.rod('#a2552f', [x + a, 2.4, z + b], [x + a * 1.2, 2.85, z + b * 1.2], .011, .011, 5); } slab(1.94, 3.25, 2.15); });
      range(7, j => range(8 - (j > 4 ? (j - 4) * 2 : 0), i => D.box((i * 7 + j * 3) % 4 ? '#c25a3c' : '#a94a30', -1.18 + i * .31 + (j % 2) * .1, j * .13, -.85, .29, .115, .16, .01))); });
    // bamboo scaffolding along the front
    D.thing(-1.45, -.3, 0, () => { for (const x of [-1.5, -.5, .5, 1.5]) D.rod(pole, [x, 0, 0], [x, 2.7, 0], .032, .028, 8); for (const y of [.95, 2.0]) D.rod(pole, [-1.65, y, .03], [1.65, y, .03], .028, .028, 8); D.rod(pole, [-1.5, .1, .05], [-.5, 1.9, .05], .024, .024, 8); D.box(WOOD, 0, 2.03, -.12, 3.2, .05, .34, .01); });
    // bricks being laid on a low wall
    D.thing(.95, .3, 0, () => { range(5, j => range(7 - (j > 3 ? 3 : 0), i => D.box((i * 5 + j * 3) % 4 ? '#c25a3c' : '#a94a30', -.98 + i * .33 + (j % 2) * .12, j * .15, 0, .31, .135, .2, .012))); D.box('#cfcbc2', -.55, .75, 0, 1.0, .02, .18, .005); });
    const a = { top: '#e8762e', vest: '#ffe9a6', hat: 'hard', skin: SKIN[1], legs: '#46545c', wide: 1.05 };
    K.person(.85, -.3, .05, { ...a, s: 1, move: 1, R: [.2, 1.0, .5], L: [-.2, .95, .44], hold: () => { D.box('#c25a3c', .2, 1.0, .58, .28, .1, .16, .01); } });
    K.person(2.15, -.75, -.55, { top: '#3a96e0', long: 1, bun: 1, skin: SKIN[0], legs: '#7a3151', s: 1, R: [.26, 1.72, .05], L: [-.26, 1.72, .05], hold: () => { K.ring('#d4392b', 0, 1.72, 0, .08, .03, 16, 6); D.lathe('#6d7a80', 0, 1.76, 0, [[0, 0], [.16, 0], [.27, .1], [.255, .1], [.15, .03]], 22); D.ball('#d6ad70', 0, 1.84, 0, .2, 1, .42, 1); } });
    // the concrete mixer
    D.thing(1.55, -1.95, -.35, () => { for (const x of [-.42, .42]) { D.rod('#e0a21b', [x, .1, -.35], [x, .85, 0], .035); D.rod('#e0a21b', [x, .1, .35], [x, .85, 0], .035); } for (const x of [-.5, .5]) D.group(x, .2, -.35, 0, () => D.roll(0, 0, 0, Q, () => { D.can(INK, 0, -.05, 0, .2, .1, .2, 18); })); D.tip(0, .95, 0, .75, () => D.fx({ k: 3, a: 1.4, axis: [0, 1, 0], at: [0, 0, 0] }, () => { D.lathe(YEL, 0, -.42, 0, [[0, 0], [.26, 0], [.44, .2], [.46, .5], [.28, .88], [.25, .88], [.4, .5]], 24); range(6, i => D.group(0, 0, 0, i * 1.047, () => D.box(INK, 0, -.16, .455, .07, .2, .03, .005))); })); });
    // sand, cement and water
    D.thing(2.75, -1.5, 0, () => D.lathe('#d6ad70', 0, 0, 0, [[.62, 0], [.4, .22], [.14, .42], [0, .46]], 20)); D.thing(2.75, .55, 0, () => range(6, i => D.box(i % 2 ? '#cfd0cb' : '#bfc1bb', i % 2 * .04, (i / 2 | 0) * .15 + 0, -.24 + (i % 2) * .48, .62, .15, .44, .06))); D.thing(2.0, 1.9, .4, () => { D.lathe(ORA, 0, .04, 0, [[.14, 0], [.03, .46], [0, .47]], 16); D.box(ORA, 0, 0, 0, .36, .04, .36); D.lathe(WHITE, 0, .2, 0, [[.1, 0], [.075, .11]], 16); });
    // shade to rest in
    D.thing(-2.35, 1.75, 0, () => { for (const x of [-.8, .85]) for (const z of [-.75, .75]) D.rod(pole, [x, 0, z], [x, x < 0 ? 1.85 : 2.1, z], .03, .028, 8); D.fx({ k: 0, t: .55 }, () => { D.roll(0, 1.98, 0, .15, () => D.box('#2b78bd', 0, 0, 0, 1.95, .035, 1.75, .01)); }); });
    D.thing(-.45, -.24, 0, () => D.group(0, 1.02, 0, 0, () => K.board()));
    K.water(-2.9, 1.35); K.rest(-2.3, 1.95, .55, a); K.logger(.55, 1.8);
  }
};
root.Rooms = rooms;
})(typeof self !== 'undefined' ? self : this);
