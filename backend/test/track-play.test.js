const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../src/models/user.model');
const Track = require('../src/models/track.model');
const History = require('../src/models/play-history.model');
const Subscriptions = require('../src/models/subscription.model');
const routes = require('../src/modules/tracks/tracks.routes');
const original = { user: User.findById, track: Track.findById, history: History.recordPlay, license: Subscriptions.findActiveSubscription };
let server, base, recorded = [], licensed = true;

before(async () => {
  User.findById = async id => ({ id, role: id === 2 ? 'BUSINESS' : 'ARTIST', is_active: true });
  Track.findById = async () => ({ id: 42, status: 'APPROVED' });
  Subscriptions.findActiveSubscription = async () => licensed ? { id: 1 } : null;
  History.recordPlay = async values => { recorded.push(values); return { isSpam: false }; };
  const app = express(); app.use(express.json()); app.use('/api', routes);
  server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => {
  User.findById = original.user; Track.findById = original.track;
  History.recordPlay = original.history; Subscriptions.findActiveSubscription = original.license;
  await new Promise(resolve => server.close(resolve));
});
const report = (body, id = 2) => fetch(base + '/api/track-play', { method: 'POST',
  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${jwt.sign({ sub: id }, process.env.JWT_SECRET || 'local-development-secret')}` },
  body: JSON.stringify(body) });

test('player played_seconds and legacy listened_seconds both preserve actual duration', async () => {
  recorded = [];
  assert.equal((await report({ track_id: 42, played_seconds: 37 })).status, 200);
  assert.equal((await report({ track_id: 42, listened_seconds: 41 })).status, 200);
  assert.deepEqual(recorded.map(row => row.listenedSeconds), [37, 41]);
});

test('invalid durations, previews and unlicensed users never record plays', async () => {
  recorded = [];
  for (const seconds of [undefined, 29, '30', -1, 86401]) {
    assert.equal((await report({ track_id: 42, played_seconds: seconds })).status, 400);
  }
  assert.equal((await report({ track_id: 42, played_seconds: 31 }, 1)).status, 403);
  licensed = false;
  try { assert.equal((await report({ track_id: 42, played_seconds: 31 })).status, 403); }
  finally { licensed = true; }
  assert.equal(recorded.length, 0);
});
