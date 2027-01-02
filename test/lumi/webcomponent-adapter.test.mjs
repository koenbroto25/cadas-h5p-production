import test from 'node:test';
import assert from 'node:assert/strict';
import { createLumiWebComponentCallbacks, mountLumiElements } from '../../src/lumi/webcomponent-adapter.mjs';

const validRequest = {
  params: { params: { question: 'Q' }, metadata: { title: 'Demo' } },
  library: { machineName: 'H5P.MultiChoice', majorVersion: 1, minorVersion: 16 }
};

test('new editor callback loads model without content ID', async () => {
  let received = 'unset';
  const callbacks = createLumiWebComponentCallbacks({
    api: {
      loadEditorModel: async (id) => { received = id; return { libraries: [] }; },
      loadPlayerModel: async () => ({}),
      saveContent: async () => ({ contentId: 'content_001' })
    },
    authorizeContentId: async () => assert.fail('new content must not authorize a stored ID')
  });
  assert.deepEqual(await callbacks.editor.loadContentCallback(undefined), { libraries: [] });
  assert.equal(received, undefined);
});

test('existing editor and player loads are authorized and use exact ID', async () => {
  const authorized = [];
  const calls = [];
  const callbacks = createLumiWebComponentCallbacks({
    api: {
      loadEditorModel: async (id) => { calls.push(['editor', id]); return { library: {}, metadata: {}, params: {} }; },
      loadPlayerModel: async (id) => { calls.push(['player', id]); return { scripts: [] }; },
      saveContent: async () => ({ contentId: 'content_001' })
    },
    authorizeContentId: async (id) => authorized.push(id)
  });
  await callbacks.editor.loadContentCallback('content_001');
  await callbacks.player.loadContentCallback('content_001');
  assert.deepEqual(authorized, ['content_001', 'content_001']);
  assert.deepEqual(calls, [['editor', 'content_001'], ['player', 'content_001']]);
});

test('save callback validates payload and returns server-assigned ID', async () => {
  let saved;
  const callbacks = createLumiWebComponentCallbacks({
    api: {
      loadEditorModel: async () => ({}),
      loadPlayerModel: async () => ({}),
      saveContent: async (id, body) => { saved = { id, body }; return { contentId: 'content_001', metadata: {} }; }
    },
    authorizeContentId: async () => {}
  });
  const result = await callbacks.editor.saveContentCallback(undefined, validRequest);
  assert.equal(saved.id, undefined);
  assert.equal(saved.body, validRequest);
  assert.equal(result.contentId, 'content_001');
});

test('rejects malformed IDs, unauthorized content, malformed save and invalid server IDs', async () => {
  const callbacks = createLumiWebComponentCallbacks({
    api: {
      loadEditorModel: async () => ({ library: {}, metadata: {}, params: {} }),
      loadPlayerModel: async () => ({}),
      saveContent: async () => ({ contentId: '../escape' })
    },
    authorizeContentId: async (id) => { if (id === 'blocked_01') throw new Error('forbidden'); }
  });
  await assert.rejects(callbacks.editor.loadContentCallback('../bad'));
  await assert.rejects(callbacks.editor.loadContentCallback('blocked_01'), /forbidden/);
  await assert.rejects(callbacks.editor.saveContentCallback(undefined, {}), /Malformed/);
  await assert.rejects(callbacks.editor.saveContentCallback(undefined, validRequest), /invalid saved content ID/);
});

test('mounts callbacks and preserves explicit create/edit mode', async () => {
  const attrs = {};
  const editor = { save: async () => 'saved', setAttribute: (k, v) => { attrs['e:' + k] = v; } };
  const player = { setAttribute: (k, v) => { attrs['p:' + k] = v; } };
  const callbacks = createLumiWebComponentCallbacks({
    api: { loadEditorModel: async () => ({}), loadPlayerModel: async () => ({}), saveContent: async () => ({ contentId: 'content_001' }) },
    authorizeContentId: async () => {}
  });
  const mounted = mountLumiElements({ editor, player, callbacks });
  assert.equal(attrs['e:content-id'], 'new');
  assert.equal(attrs['p:content-id'], '');
  assert.equal(typeof editor.loadContentCallback, 'function');
  assert.equal(typeof editor.saveContentCallback, 'function');
  assert.equal(typeof player.loadContentCallback, 'function');
  assert.equal(await mounted.save(), 'saved');
});
