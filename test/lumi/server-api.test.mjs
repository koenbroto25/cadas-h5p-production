import test from 'node:test';
import assert from 'node:assert/strict';
import { createLumiServerApi } from '../../src/lumi/server-api.mjs';

const user = Object.freeze({ id: 'local-owner', name: 'CADAS API Test' });

test('existing editor model is flattened to the exact Web Component contract', async () => {
  const expectedParams = { question: 'Select the even number', answers: [2, 3] };
  const expectedMetadata = { title: 'Synthetic model' };
  const editor = {
    setRenderer(renderer) { this.renderer = renderer; },
    async render(id, language, actingUser) {
      assert.equal(id, 'content_001');
      assert.equal(language, 'en');
      assert.equal(actingUser.id, user.id);
      return { scripts: [], styles: [], integration: { editor: {} } };
    },
    async getContent(id, actingUser) {
      assert.equal(id, 'content_001');
      assert.equal(actingUser.id, user.id);
      return {
        h5p: { title: expectedMetadata.title },
        library: 'H5P.MultiChoice 1.16',
        params: { metadata: expectedMetadata, params: expectedParams }
      };
    },
    async saveOrUpdateContentReturnMetaData() {
      return { id: 'content_002', metadata: { title: 'Saved' } };
    }
  };
  const player = {
    setRenderer(renderer) { this.renderer = renderer; },
    async render() { return { scripts: [], styles: [] }; }
  };

  const api = createLumiServerApi({ editor, player, user });
  const model = await api.loadEditorModel('content_001');

  assert.equal(model.library, 'H5P.MultiChoice 1.16');
  assert.deepEqual(model.metadata, expectedMetadata);
  assert.deepEqual(model.params, expectedParams);
  assert.equal(model.params.metadata, undefined);
});

test('new editor model does not fabricate existing-content fields', async () => {
  const editor = {
    setRenderer() {},
    async render(id) {
      assert.equal(id, undefined);
      return { scripts: [], styles: [], integration: { editor: {} } };
    },
    async getContent() { assert.fail('new content must not call getContent'); },
    async saveOrUpdateContentReturnMetaData() { return { id: 'content_002', metadata: {} }; }
  };
  const player = { setRenderer() {}, async render() { return {}; } };
  const api = createLumiServerApi({ editor, player, user });
  const model = await api.loadEditorModel(undefined);
  assert.deepEqual(model, { scripts: [], styles: [], integration: { editor: {} } });
});

test('save bridge forwards the Web Component library string and nested params contract', async () => {
  let args;
  const editor = {
    setRenderer() {},
    async render() { return {}; },
    async getContent() { return {}; },
    async saveOrUpdateContentReturnMetaData(...values) {
      args = values;
      return { id: 'content_002', metadata: { title: 'Saved' } };
    }
  };
  const player = { setRenderer() {}, async render() { return {}; } };
  const api = createLumiServerApi({ editor, player, user });
  const body = {
    library: 'H5P.MultiChoice 1.16',
    params: { params: { question: 'Q' }, metadata: { title: 'Saved' } }
  };
  const result = await api.saveContent(undefined, body);
  assert.equal(args[0], undefined);
  assert.deepEqual(args[1], body.params.params);
  assert.deepEqual(args[2], body.params.metadata);
  assert.equal(args[3], body.library);
  assert.equal(args[4].id, user.id);
  assert.deepEqual(result, { contentId: 'content_002', metadata: { title: 'Saved' } });
});


test('save callback normalizes Lumi numeric filesystem content IDs to browser strings', async () => {
  const editor = {
    setRenderer() {},
    async render() { return {}; },
    async getContent() { return {}; },
    async saveOrUpdateContentReturnMetaData() {
      return { id: 4294967295, metadata: { title: 'Numeric ID fixture' } };
    }
  };
  const player = { setRenderer() {}, async render() { return {}; } };
  const api = createLumiServerApi({ editor, player, user: { id: 'synthetic' } });
  const result = await api.saveContent(undefined, {
    library: 'H5P.MultiChoice 1.16',
    params: { params: {}, metadata: {} }
  });
  assert.equal(result.contentId, '4294967295');
  assert.equal(typeof result.contentId, 'string');
});
