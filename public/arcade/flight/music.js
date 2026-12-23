// One sequencer for every world: the same chords and tempo throughout, played by each world's own instruments, so a
// seam can crossfade them on the beat. A tap plays the next chord note in the world's lead voice.
import { sound } from '../kit.js';
const Q = .15;                                     // a sixteenth note: 100 beats a minute, so a beat is 0.6 s
const CH = [[146.83, 174.61, 220, 261.63, 329.63], [116.54, 174.61, 220, 293.66, 349.23], [174.61, 220, 261.63, 329.63, 392], [130.81, 196, 246.94, 293.66, 329.63]];
export function band() {
  let echo = null, verb = null, i = 0, next = 0, taps = 0;
  const S = sound((ctx, out, S) => { echo = S.echo(Q * 3, .34, 2600); verb = S.verb(2.4, 2.8); return {}; });
  const VOICE = {
    pluck: (f, g, t) => { S.tone({ type: 'triangle', f, a: .002, d: .3, g, at: t }); S.tone({ type: 'triangle', f: f * 2, a: .002, d: .1, g: g * .35, at: t, to: echo }); },
    glass: (f, g, t) => [[1, .8, 1.3], [2.76, .22, .5], [5.4, .08, .25]].forEach(([m, k, d]) => S.tone({ f: f * m, a: .004, d, g: g * k, at: t, to: m === 1 ? echo : S.out })),
    reed: (f, g, t) => { S.tone({ type: 'square', f, a: .012, d: .16, g: g * .34, at: t }); S.tone({ type: 'triangle', f, a: .012, d: .2, g: g * .7, at: t }); },
    organ: (f, g, t) => [1, 2, 3].forEach((m, k) => S.tone({ f: f * m, a: .05, d: .8, g: g * [.6, .3, .12][k], at: t, to: verb })),
    marimba: (f, g, t) => { S.tone({ f, a: .002, d: .28, g: g * 1.2, at: t }); S.tone({ f: f * 3.9, a: .001, d: .07, g: g * .4, at: t }); },
    chip: (f, g, t) => S.tone({ type: 'square', f, a: .001, d: .07, g: g * .42, at: t }),
    box: (f, g, t) => { S.tone({ f, a: .001, d: .6, g: g * .8, at: t, to: echo }); S.tone({ f: f * 4.02, a: .001, d: .16, g: g * .24, at: t }); },
  };
  const DRUM = {
    wood: (n, g, t) => { if (n % 8 === 0) S.tone({ f: 620, f1: 420, a: .001, d: .05, g: .16 * g, at: t }); if (n % 16 === 10) S.tone({ f: 830, f1: 600, a: .001, d: .04, g: .1 * g, at: t }); },
    kit: (n, g, t) => { if (n % 8 === 0) S.tone({ f: 130, f1: 48, d: .16, g: .4 * g, at: t }); if (n % 8 === 4) S.hiss({ type: 'bandpass', f: 1900, a: .001, d: .09, g: .16 * g, at: t }); if (n % 2) S.hiss({ type: 'highpass', f: 7000, a: .001, d: .02, g: .045 * g, at: t }); },
    clay: (n, g, t) => { if ([0, 6, 11].includes(n % 16)) S.tone({ f: 210, f1: 120, a: .001, d: .1, g: .26 * g, at: t }); if (n % 8 === 4) S.tone({ f: 420, f1: 260, a: .001, d: .06, g: .12 * g, at: t }); },
  };
  let heat = 0, hot = false;
  // what you carry adds players: hats, then a kick, then a rolling bass. Letting go brings in the whole band
  function lift(n, t) {
    const ch = CH[Math.floor(n / 16) % 4];
    if (hot || heat > .15) if (n % 4 === 2 || (heat > .55 || hot) && n % 2) S.hiss({ type: 'highpass', f: 7600, a: .001, d: .03, g: .03 + .05 * heat, at: t });
    if (hot || heat > .38) if (n % 4 === 0) S.tone({ f: 150, f1: 46, a: .001, d: .17, g: hot ? .5 : .16 + .2 * heat, at: t });
    if (hot || heat > .75) S.tone({ type: 'sawtooth', f: ch[0] / 2, a: .003, d: .09, g: hot ? .09 : .04, at: t });
    if (hot && n % 8 === 4) S.hiss({ type: 'bandpass', f: 1800, a: .001, d: .14, g: .24, at: t });
    if (hot && n % 2 === 0) S.tone({ type: 'sawtooth', f: ch[[4, 3, 2, 3][n / 2 % 4]] * 2, a: .003, d: .16, g: .05, at: t, to: echo });
  }
  function sixteenth(n, t, m, g) {
    if (g < .02) return; const ch = CH[Math.floor(n / 16) % 4], bar = n % 16;
    if (n % 2 === 0) { const a = m.arp[(n / 2) % 8]; if (a >= 0) VOICE[m.lead](ch[a] * m.oct * (n % 32 >= 24 && a === 4 ? 1.5 : 1), .085 * g, t); }
    if (bar === 0 || bar === 6 || bar === 10) S.tone({ type: 'triangle', f: ch[0] / 2 * (bar === 10 ? 1.5 : 1), a: .006, d: .34, g: m.bass * g, at: t });
    if (m.pad && bar === 0) [0, 2, 4].forEach((k, j) => S.tone({ type: 'sawtooth', f: ch[k], a: .5, d: 1.9, g: m.pad * g, detune: (j - 1) * 8, at: t, to: verb }));
    if (m.perc) DRUM[m.perc](n, g, t);
  }
  return {
    S,
    // a, b: the two worlds' music sheets; m: how far the change from a to b has got
    tick(a, b, m, carry = 0, breaking = false) { heat = carry; hot = breaking; if (!S.on) return; const now = S.ctx.currentTime; if (next < now - .05) next = now + .03; while (next < now + .12) { sixteenth(i, next, a, 1 - m); if (m > 0) sixteenth(i, next, b, m); lift(i, next); i++; next += Q; } },
    tap(m) { if (!S.on) return; const ch = CH[Math.floor(i / 16) % 4]; VOICE[m.lead](ch[[2, 4, 3, 4][taps++ % 4]] * m.oct * 2, .1, 0); S.hiss({ type: 'bandpass', f: 700, f1: 1500, a: .008, d: .12, g: .09 }); },
    // each piece is the next note up a scale over the current chord, so a clean line plays a tune
    piece(chain, m) { if (!S.on) return; const ch = CH[Math.floor(i / 16) % 4], n = (chain - 1) % 15, f = ch[n % 5] * (1 << Math.floor(n / 5)); VOICE[m.lead](f * 2, .13, 0); S.tone({ f: f * 4, a: .001, d: .12, g: .035, to: echo }); },
    ready(n) { if (!S.on) return; const ch = CH[Math.floor(i / 16) % 4]; [0, 2, 4].forEach((k, j) => S.tone({ type: 'triangle', f: ch[k] * (n > 2 ? 4 : 2), a: .003, d: .5, g: .1, at: S.ctx.currentTime + j * .045, to: echo })); S.tone({ f: 90 + n * 14, f1: 60, d: .2, g: .3 }); },
    miss() { S.on && S.tone({ type: 'triangle', f: 190, f1: 120, a: .004, d: .16, g: .1 }); },
    land(v, m) { if (!S.on) return; S.tone({ f: 170 + 60 * v, f1: 80, a: .001, d: .09, g: .14 + .2 * v }); S.hiss({ type: 'bandpass', f: 1500, q: 2, a: .001, d: .03, g: .1 * v }); },
    burst() { if (!S.on) return; S.hiss({ type: 'bandpass', f: 260, f1: 6000, q: .7, a: .12, d: .5, g: .32 }); S.tone({ type: 'sawtooth', f: 73, f1: 294, a: .01, d: .4, g: .14 }); S.tone({ f: 180, f1: 40, d: .5, g: .6 }); },
    smash(k) { if (!S.on) return; const ch = CH[Math.floor(i / 16) % 4], u = Math.pow(2, (k - 1) / 6); S.tone({ f: 170, f1: 36, a: .001, d: .34, g: .7 }); S.hiss({ type: 'lowpass', f: 5200, f1: 300, a: .001, d: .34, g: .42 }); [0, 2, 4].forEach(q => S.tone({ type: 'sawtooth', f: ch[q] * u, a: .003, d: .42, g: .07, to: verb })); S.tone({ type: 'square', f: ch[4] * 2 * u, a: .002, d: .2, g: .05, to: echo }); },
    settle() { if (!S.on) return; const ch = CH[Math.floor(i / 16) % 4]; ch.forEach((f, j) => S.tone({ f: f * 2, a: .01, d: .9, g: .06, at: S.ctx.currentTime + j * .03, to: verb })); },
    gold() { if (!S.on) return; const ch = CH[Math.floor(i / 16) % 4]; [0, 2, 4, 3, 4].forEach((q, j) => S.tone({ type: 'triangle', f: ch[q] * 4, a: .002, d: .4, g: .1, at: S.ctx.currentTime + j * .075, to: echo })); },
    // a gap rings one note for each time it's multiplied
    gap(m = 1) { if (!S.on) return; const ch = CH[Math.floor(i / 16) % 4]; for (let q = 0; q < m; q++) S.tone({ f: ch[(4 + q) % 5] * (q ? 8 : 4), a: .002, d: .3, g: .07 / (1 + q * .25), at: S.ctx.currentTime + q * .035, to: echo }); },
    clock() { S.on && S.hiss({ type: 'bandpass', f: 3400, q: 9, a: .001, d: .03, g: .3 }); },
    seam() { if (!S.on) return; S.hiss({ type: 'bandpass', f: 300, f1: 4200, q: .8, a: .5, d: .9, g: .1, to: verb }); },
    hit() { if (!S.on) return; S.tone({ f: 120, f1: 38, d: .4, g: .6 }); S.hiss({ type: 'lowpass', f: 2200, f1: 200, a: .001, d: .3, g: .35 }); },
    start() { S.start(); next = 0; }, stop() { S.stop(); },
  };
}
