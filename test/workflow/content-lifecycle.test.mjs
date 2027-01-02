import test from 'node:test';
import assert from 'node:assert/strict';
import { createContentLifecycle, transitionContentLifecycle } from '../../src/workflow/content-lifecycle.mjs';

const author = { id: 'author-1', role: 'author', authenticatedBy: 'server' };
const reviewer = { id: 'reviewer-1', role: 'reviewer', authenticatedBy: 'server' };
const publisher = { id: 'publisher-1', role: 'publisher', authenticatedBy: 'server' };
const version = { id: 'version-1', sha256: 'a'.repeat(64) };
const key = (n) => `request-key-${String(n).padStart(2, '0')}`;
const step = (record, to, actor, n, extra = {}) => transitionContentLifecycle({
  record, to, actor, expectedRevision: record.revision, idempotencyKey: key(n),
  now: '2027-01-02T00:00:00.000Z', ...extra
});

test('creates a draft and enforces the valid lifecycle through publish and withdrawal', () => {
  let record = createContentLifecycle({ contentId: 'content-1', actor: author, now: '2027-01-02T00:00:00.000Z' });
  record = step(record, 'VALIDATED', author, 1, { version });
  record = step(record, 'IN_REVIEW', author, 2, { version });
  record = step(record, 'APPROVED', reviewer, 3, { version });
  record = step(record, 'PUBLISHED', publisher, 4, { version });
  assert.equal(record.state, 'PUBLISHED');
  assert.equal(record.audit.length, 4);
  assert.equal(record.currentVersion.sha256, version.sha256);
  record = step(record, 'WITHDRAWN', publisher, 5);
  assert.equal(record.state, 'WITHDRAWN');
  assert.equal(record.audit.length, 5);
});

test('rejects browser-shaped actor identity', () => {
  assert.throws(() => createContentLifecycle({
    contentId: 'content-1', actor: { id: 'attacker', role: 'owner' }
  }), { code: 'UNAUTHENTICATED_ACTOR' });
});

test('rejects stale revision and invalid transitions', () => {
  const record = createContentLifecycle({ contentId: 'content-1', actor: author });
  assert.throws(() => transitionContentLifecycle({
    record, to: 'PUBLISHED', actor: author, expectedRevision: 9, idempotencyKey: key(1)
  }), { code: 'STALE_REVISION' });
  assert.throws(() => step(record, 'PUBLISHED', author, 2), { code: 'INVALID_TRANSITION' });
});

test('idempotency replay returns the unchanged record without duplicate audit events', () => {
  const draft = createContentLifecycle({ contentId: 'content-1', actor: author });
  const first = step(draft, 'VALIDATED', author, 3, { version });
  const replay = transitionContentLifecycle({
    record: first, to: 'VALIDATED', actor: author, expectedRevision: 0,
    idempotencyKey: key(3), version
  });
  assert.equal(replay, first);
  assert.equal(replay.audit.length, 1);
});

test('prevents same actor from submitting and approving the same version', () => {
  let record = createContentLifecycle({ contentId: 'content-1', actor: author });
  record = step(record, 'VALIDATED', author, 4, { version });
  record = step(record, 'IN_REVIEW', author, 5, { version });
  assert.throws(() => step(record, 'APPROVED', author, 6, { version }), { code: 'SELF_APPROVAL' });
});

test('requires exact approved immutable version for publication', () => {
  let record = createContentLifecycle({ contentId: 'content-1', actor: author });
  record = step(record, 'VALIDATED', author, 7, { version });
  record = step(record, 'IN_REVIEW', author, 8, { version });
  record = step(record, 'APPROVED', reviewer, 9, { version });
  assert.throws(() => step(record, 'PUBLISHED', publisher, 10, {
    version: { id: 'version-2', sha256: 'b'.repeat(64) }
  }), { code: 'VERSION_MISMATCH' });
});

test('enforces role policy and immutable checksum format', () => {
  const draft = createContentLifecycle({ contentId: 'content-1', actor: author });
  assert.throws(() => step(draft, 'VALIDATED', reviewer, 11, { version }), { code: 'FORBIDDEN' });
  assert.throws(() => step(draft, 'VALIDATED', author, 12, {
    version: { id: 'bad', sha256: 'not-a-hash' }
  }), { code: 'INVALID_VERSION' });
});
