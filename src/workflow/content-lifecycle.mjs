import { createHash } from 'node:crypto';

export const CONTENT_STATES = Object.freeze([
  'DRAFT', 'VALIDATED', 'IN_REVIEW', 'CHANGES_REQUESTED',
  'APPROVED', 'PUBLISHED', 'WITHDRAWN'
]);

const TRANSITIONS = Object.freeze({
  DRAFT: ['VALIDATED', 'WITHDRAWN'],
  VALIDATED: ['DRAFT', 'IN_REVIEW', 'WITHDRAWN'],
  IN_REVIEW: ['CHANGES_REQUESTED', 'APPROVED', 'WITHDRAWN'],
  CHANGES_REQUESTED: ['DRAFT', 'WITHDRAWN'],
  APPROVED: ['PUBLISHED', 'WITHDRAWN'],
  PUBLISHED: ['WITHDRAWN'],
  WITHDRAWN: []
});

const isRecord = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const fail = (code, message) => {
  const error = new Error(message);
  error.code = code;
  throw error;
};
const sha256 = (value) => createHash('sha256').update(value).digest('hex');

function assertServerActor(actor) {
  if (!isRecord(actor) || actor.authenticatedBy !== 'server'
    || typeof actor.id !== 'string' || !actor.id.trim()
    || !['author', 'reviewer', 'publisher', 'owner'].includes(actor.role)) {
    fail('UNAUTHENTICATED_ACTOR', 'A server-authenticated actor with an allowed role is required.');
  }
}

function assertImmutableVersion(version) {
  if (!isRecord(version) || typeof version.id !== 'string' || !version.id.trim()
    || !/^[a-f0-9]{64}$/.test(version.sha256 ?? '')) {
    fail('INVALID_VERSION', 'An immutable version ID and SHA-256 checksum are required.');
  }
}

export function createContentLifecycle({ contentId, actor, now = new Date().toISOString() }) {
  assertServerActor(actor);
  if (typeof contentId !== 'string' || !contentId.trim()) {
    fail('INVALID_CONTENT_ID', 'A content ID is required.');
  }
  if (Number.isNaN(Date.parse(now))) fail('INVALID_TIMESTAMP', 'A valid ISO timestamp is required.');
  return Object.freeze({
    contentId,
    state: 'DRAFT',
    revision: 0,
    currentVersion: null,
    audit: [],
    idempotency: {},
    createdAt: now,
    updatedAt: now,
    createdBy: actor.id
  });
}

/**
 * Pure local lifecycle transition. Actor identity must come from the trusted
 * server session, never from request JSON. Persistence is deliberately left
 * to a future adapter; this function is safe to unit-test without a database.
 */
export function transitionContentLifecycle({
  record, to, actor, expectedRevision, idempotencyKey,
  version, reason = '', now = new Date().toISOString()
}) {
  assertServerActor(actor);
  if (!isRecord(record) || !CONTENT_STATES.includes(record.state)
    || !Number.isSafeInteger(record.revision) || record.revision < 0) {
    fail('INVALID_RECORD', 'A valid lifecycle record is required.');
  }
  if (typeof idempotencyKey !== 'string' || !/^[A-Za-z0-9._:-]{8,128}$/.test(idempotencyKey)) {
    fail('INVALID_IDEMPOTENCY_KEY', 'A stable idempotency key is required.');
  }
  if (record.idempotency?.[idempotencyKey]) return record;
  if (!Number.isSafeInteger(expectedRevision) || expectedRevision !== record.revision) {
    fail('STALE_REVISION', 'The lifecycle record has changed; reload before retrying.');
  }
  if (Number.isNaN(Date.parse(now))) fail('INVALID_TIMESTAMP', 'A valid ISO timestamp is required.');
  if (!TRANSITIONS[record.state]?.includes(to)) {
    fail('INVALID_TRANSITION', `Transition ${record.state} → ${to} is not allowed.`);
  }
  if (typeof reason !== 'string' || reason.length > 2000) {
    fail('INVALID_REASON', 'Reason must be a string of at most 2000 characters.');
  }

  const priorVersion = record.currentVersion;
  let nextVersion = priorVersion;
  if (['VALIDATED', 'IN_REVIEW', 'APPROVED', 'PUBLISHED'].includes(to)) {
    assertImmutableVersion(version);
    nextVersion = Object.freeze({ id: version.id, sha256: version.sha256 });
  } else if (version !== undefined) {
    assertImmutableVersion(version);
    nextVersion = Object.freeze({ id: version.id, sha256: version.sha256 });
  }
  if (['IN_REVIEW', 'APPROVED', 'PUBLISHED'].includes(to) && !nextVersion) {
    fail('VERSION_REQUIRED', 'This transition requires an immutable content version.');
  }
  if (to === 'APPROVED' && record.audit.some((event) =>
    event.to === 'IN_REVIEW' && event.versionId === nextVersion.id
      && event.actorId === actor.id)) {
    fail('SELF_APPROVAL', 'The author/reviewer who submitted this version cannot approve it.');
  }
  if (to === 'PUBLISHED' && record.state !== 'APPROVED') {
    fail('APPROVAL_REQUIRED', 'Only an approved immutable version can be published.');
  }
  if (to === 'PUBLISHED' && (!priorVersion
    || priorVersion.id !== nextVersion.id || priorVersion.sha256 !== nextVersion.sha256)) {
    fail('VERSION_MISMATCH', 'Published version must exactly match the approved version.');
  }
  const allowedRoles = {
    VALIDATED: ['author', 'owner'],
    DRAFT: ['author', 'owner'],
    IN_REVIEW: ['author', 'owner'],
    CHANGES_REQUESTED: ['reviewer', 'owner'],
    APPROVED: ['reviewer', 'owner'],
    PUBLISHED: ['publisher', 'owner'],
    WITHDRAWN: ['owner', 'publisher']
  };
  if (!allowedRoles[to]?.includes(actor.role)) {
    fail('FORBIDDEN', `Role ${actor.role} cannot transition content to ${to}.`);
  }

  const event = Object.freeze({
    eventId: sha256(`${record.contentId}:${record.revision + 1}:${idempotencyKey}`),
    revision: record.revision + 1,
    actorId: actor.id,
    actorRole: actor.role,
    from: record.state,
    to,
    versionId: nextVersion?.id ?? null,
    checksum: nextVersion?.sha256 ?? null,
    reason,
    idempotencyKey,
    occurredAt: now
  });
  return Object.freeze({
    ...record,
    state: to,
    revision: record.revision + 1,
    currentVersion: nextVersion,
    audit: Object.freeze([...record.audit, event]),
    idempotency: Object.freeze({ ...record.idempotency, [idempotencyKey]: event.eventId }),
    updatedAt: now
  });
}
