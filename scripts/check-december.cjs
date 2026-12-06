'use strict';

// Exercise the shipped seasonal script without a browser or third-party packages.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'holy-elixir', 'december.js'), 'utf8');
const START = Date.parse('2026-12-01T00:00:00+05:30');
const END = Date.parse('2027-01-01T00:00:00+05:30');
const MIDDLE = Date.parse('2026-12-06T12:00:00+05:30');

function events() {
  const listeners = new Map();
  return {
    addEventListener(type, listener) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(listener);
    },
    removeEventListener(type, listener) { listeners.get(type)?.delete(listener); },
    emit(type, event = {}) { [...(listeners.get(type) || [])].forEach(listener => listener(event)); },
    listenerCount(type) { return listeners.get(type)?.size || 0; }
  };
}

function site(options = {}) {
  const clock = { now: options.now ?? MIDDLE };
  const classes = new Set();
  const root = {
    clientWidth: options.width || 1280,
    dataset: {},
    classList: { add(name) { classes.add(name); }, remove(name) { classes.delete(name); } },
    removeAttribute(name) { if (name === 'data-december-playing') delete this.dataset.decemberPlaying; }
  };
  const label = { textContent: '' };
  const icon = { textContent: '' };
  const attributes = new Map();
  const motion = {
    ...events(), hidden: true,
    querySelector(selector) {
      if (selector === '[data-december-label]') return label;
      if (selector === '.december-motion__icon') return icon;
      throw new Error('Unexpected motion child: ' + selector);
    },
    setAttribute(name, value) { attributes.set(name, value); }
  };
  const decorations = [motion, { hidden: true }, { hidden: true }, { hidden: true }];
  const paint = { clears: 0, arcs: 0, fills: 0, paths: [] };
  let pen = null;
  let segments = [];
  const context = {
    setTransform() {}, clearRect() { paint.clears++; },
    beginPath() { pen = null; segments = []; },
    arc() { paint.arcs++; }, fill() { paint.fills++; },
    moveTo(x, y) { pen = [x, y]; },
    lineTo(x, y) {
      assert.ok(pen, 'Each snowflake segment must begin at an explicit position');
      segments.push({ from: pen, to: [x, y] });
      pen = [x, y];
    },
    stroke() { paint.paths.push(segments.slice()); }
  };
  const canvas = {
    width: 0, height: 0,
    getContext() {
      if (options.context === 'throws') throw new Error('Canvas unavailable');
      return options.context === null ? null : context;
    }
  };
  const document = {
    ...events(), documentElement: root, hidden: false,
    querySelectorAll(selector) {
      assert.equal(selector, '[data-december]');
      return options.noDecorations ? [] : decorations;
    },
    querySelector(selector) {
      if (selector === '.december-motion') return motion;
      if (selector === '.december-snow') return canvas;
      throw new Error('Unexpected document selector: ' + selector);
    }
  };
  const reduced = { ...events(), matches: !!options.reduced };
  const rafs = new Map();
  const timers = new Map();
  let id = 0;
  const window = {
    ...events(), innerHeight: 900, devicePixelRatio: 3,
    matchMedia(query) { assert.equal(query, '(prefers-reduced-motion: reduce)'); return reduced; },
    requestAnimationFrame(callback) { rafs.set(++id, callback); return id; },
    cancelAnimationFrame(frame) { rafs.delete(frame); },
    setTimeout(callback, delay) { timers.set(++id, { callback, at: clock.now + delay }); return id; },
    clearTimeout(timer) { timers.delete(timer); }
  };
  const preference = options.preference || new Map();
  const sessionStorage = {
    getItem(key) {
      if (options.storageThrows) throw new Error('Storage blocked');
      return preference.get(key) ?? null;
    },
    setItem(key, value) {
      if (options.storageThrows) throw new Error('Storage blocked');
      preference.set(key, value);
    }
  };
  class FakeDate extends Date { static now() { return clock.now; } }
  vm.runInNewContext(source, { document, window, sessionStorage, Date: FakeDate, Math });

  function frame(time) {
    assert.equal(rafs.size, 1, 'Exactly one animation callback should be scheduled');
    const [key, callback] = rafs.entries().next().value;
    rafs.delete(key);
    callback(time);
  }
  function advanceTo(time) {
    assert.ok(time >= clock.now, 'Test clock must advance');
    for (let passes = 0; passes < 10; passes++) {
      const next = [...timers.entries()].filter(([, timer]) => timer.at <= time).sort((a, b) => a[1].at - b[1].at)[0];
      if (!next) { clock.now = time; return; }
      const [key, timer] = next;
      clock.now = timer.at;
      timers.delete(key);
      timer.callback();
    }
    throw new Error('Unexpected timer loop');
  }
  function visibility(hidden) { document.hidden = hidden; document.emit('visibilitychange'); }
  function reduce(value) { reduced.matches = value; reduced.emit('change', { matches: value }); }
  return { classes, root, motion, label, attributes, decorations, paint, canvas, preference, rafs, timers, document, window, reduced, frame, advanceTo, visibility, reduce };
}

for (const now of [START - 1, END, END + 1]) {
  const page = site({ now });
  assert.equal(page.classes.has('december-season'), false, 'Outside December must keep the evergreen appearance');
  assert.equal(page.rafs.size, 0);
  assert.equal(page.timers.size, 0);
  assert.ok(page.decorations.every(element => element.hidden));
}
for (const now of [START, END - 1]) {
  const page = site({ now });
  assert.ok(page.classes.has('december-season'), 'December includes its first and last milliseconds');
  assert.equal(page.root.dataset.decemberPlaying, 'true');
  assert.equal(page.rafs.size, 1);
}

const active = site();
assert.ok(active.decorations.every(element => !element.hidden));
assert.equal(active.attributes.get('aria-label'), 'Pause seasonal motion');
assert.equal(active.canvas.width, 2240, 'Canvas resolution is capped on high-DPI screens');
active.frame(100);
assert.equal(active.paint.paths.length, 52, 'A desktop frame draws one stroked shape for each snowflake');
assert.equal(active.paint.arcs, 0, 'Snowflakes must have branches rather than circular dots');
assert.equal(active.paint.fills, 0, 'Snowflakes use fine linework rather than filled particles');
for (const segments of active.paint.paths) {
  assert.ok(segments.length >= 18, 'Each snowflake needs six arms and a pair of branches on every arm');
  assert.ok(segments.every(segment => [...segment.from, ...segment.to].every(Number.isFinite)), 'All snowflake coordinates must be finite');
  const centre = segments[0].from;
  const arms = segments.filter(segment => Math.hypot(segment.from[0] - centre[0], segment.from[1] - centre[1]) < 1e-8);
  assert.equal(arms.length, 6, 'Six rays must originate at the same snowflake centre');
  const angles = arms.map(segment => Math.atan2(segment.to[1] - centre[1], segment.to[0] - centre[0])).sort((a, b) => a - b);
  for (let i = 0; i < angles.length; i++) {
    const gap = (angles[(i + 1) % angles.length] - angles[i] + Math.PI * 2) % (Math.PI * 2);
    assert.ok(Math.abs(gap - Math.PI / 3) < 1e-8, 'The six snowflake arms should be evenly spaced');
  }
}
assert.equal(active.rafs.size, 1);
active.motion.emit('click');
assert.equal(active.root.dataset.decemberPlaying, 'false', 'Pause must stop CSS motion as well as canvas');
assert.equal(active.rafs.size, 0);
assert.equal(active.attributes.get('aria-label'), 'Play seasonal motion');
assert.equal(active.preference.get('zubrex-december-motion'), 'paused');
const revisited = site({ preference: active.preference });
assert.equal(revisited.root.dataset.decemberPlaying, 'false', 'User pause survives navigation during the session');
assert.equal(revisited.rafs.size, 0);
revisited.motion.emit('click');
assert.equal(revisited.root.dataset.decemberPlaying, 'true');
assert.equal(revisited.rafs.size, 1);
assert.equal(revisited.preference.get('zubrex-december-motion'), 'playing');

const reduced = site({ reduced: true });
assert.equal(reduced.root.dataset.decemberPlaying, 'false');
assert.equal(reduced.rafs.size, 0);
assert.equal(reduced.motion.hidden, true);
reduced.reduce(false);
assert.equal(reduced.rafs.size, 1);
assert.equal(reduced.motion.hidden, false);
reduced.reduce(true);
assert.equal(reduced.rafs.size, 0, 'A changed OS preference cancels scheduled motion');
assert.equal(reduced.root.dataset.decemberPlaying, 'false');
assert.ok(reduced.paint.clears > 0);

const background = site();
background.visibility(true);
assert.equal(background.rafs.size, 0);
assert.equal(background.root.dataset.decemberPlaying, 'false');
background.visibility(false);
assert.equal(background.rafs.size, 1, 'A visible page resumes a single animation loop');
background.motion.emit('click');
background.visibility(true);
background.visibility(false);
assert.equal(background.rafs.size, 0, 'Returning to the tab must respect explicit pause');

for (const context of [null, 'throws']) {
  const page = site({ context });
  assert.ok(page.classes.has('december-season'), 'CSS artwork remains usable when canvas is unavailable');
  assert.equal(page.rafs.size, 0);
  assert.ok(page.decorations.every(element => !element.hidden));
  page.motion.emit('click');
  assert.equal(page.root.dataset.decemberPlaying, 'false');
}
const noStorage = site({ storageThrows: true });
noStorage.motion.emit('click');
assert.equal(noStorage.root.dataset.decemberPlaying, 'false', 'Blocked storage must not break visitor controls');
assert.equal(noStorage.rafs.size, 0);
const noMarkup = site({ noDecorations: true });
assert.equal(noMarkup.rafs.size, 0);
assert.equal(noMarkup.timers.size, 0);

const rollover = site({ now: END - 1000 });
rollover.advanceTo(END + 21);
assert.equal(rollover.classes.has('december-season'), false, 'A page left open across January reverts automatically');
assert.equal(rollover.root.dataset.decemberPlaying, undefined);
assert.ok(rollover.decorations.every(element => element.hidden));
assert.equal(rollover.rafs.size, 0);
assert.equal(rollover.timers.size, 0);
assert.equal(rollover.window.listenerCount('resize'), 0);
assert.equal(rollover.document.listenerCount('visibilitychange'), 0);
assert.equal(rollover.reduced.listenerCount('change'), 0);
assert.equal(rollover.motion.listenerCount('click'), 0);
const sleeping = site({ now: END - 1000 });
sleeping.visibility(true);
sleeping.advanceTo(END + 21);
sleeping.visibility(false);
assert.equal(sleeping.rafs.size, 0, 'A tab sleeping across expiry cannot restart snowfall');
assert.equal(sleeping.classes.has('december-season'), false);

console.log('PASS: December date boundaries, expiry, playback preferences, reduced motion, visibility and optional platform APIs.');
