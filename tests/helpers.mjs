// Shared helpers for the regression tests.
import { expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const BASE_DIR = path.join(path.dirname(new URL(import.meta.url).pathname), 'baseline');

// Fails the test on any JavaScript error in the page.
// Network errors (offline CDN, fonts) are ignored: they are not bugs in the app.
export function watchErrors(page) {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  return {
    check: () => expect(errors, 'JavaScript errors in the page:\n' + errors.join('\n')).toEqual([]),
  };
}

// Rounds every number so tiny float noise does not count as a change.
export function round(v) {
  if (typeof v === 'number') return Math.round(v * 100) / 100;
  if (Array.isArray(v)) return v.map(round);
  if (v && typeof v === 'object') {
    const o = {};
    for (const k of Object.keys(v).sort()) o[k] = round(v[k]);
    return o;
  }
  return v;
}

// Compares {key: value} against tests/baseline/<name>.json and reports exactly which keys
// were added, removed or changed. Run with UPDATE_BASELINE=1 to accept the current state.
export function compareBaseline(name, current) {
  const file = path.join(BASE_DIR, name + '.json');
  current = round(current);
  if (process.env.UPDATE_BASELINE || !fs.existsSync(file)) {
    fs.mkdirSync(BASE_DIR, { recursive: true });
    fs.writeFileSync(file, JSON.stringify(current, null, 1) + '\n');
    return;
  }
  const saved = JSON.parse(fs.readFileSync(file, 'utf8'));
  const added = Object.keys(current).filter(k => !(k in saved));
  const removed = Object.keys(saved).filter(k => !(k in current));
  const changed = Object.keys(current).filter(k => k in saved && JSON.stringify(current[k]) !== JSON.stringify(saved[k]));
  const report = [
    added.length && 'ADDED:\n  ' + added.join('\n  '),
    removed.length && 'REMOVED (was there before, now missing):\n  ' + removed.join('\n  '),
    changed.length && 'CHANGED:\n  ' + changed.join('\n  '),
  ].filter(Boolean).join('\n');
  expect(report, `"${name}" differs from the baseline. If ONLY the items you meant to change are listed, ` +
    `run "npm run accept" and commit tests/baseline. Otherwise something else was broken:\n${report}`).toBe('');
}
