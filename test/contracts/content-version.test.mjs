import test from 'node:test'; import assert from 'node:assert/strict';
import { validateContentVersion } from '../../src/contracts/content-version.mjs';
const valid={contentId:'math-lesson-01',version:'v1',objectKey:'h5p/math-lesson-01/v1/package.h5p',checksumSha256:'a'.repeat(64),contentType:'application/zip',dependencies:[{machineName:'H5P.MultiChoice',majorVersion:1,minorVersion:16}],status:'draft',createdAt:'2026-12-30T00:00:00.000Z'};
test('accepts valid immutable content version metadata',()=>{const result=validateContentVersion(valid);assert.equal(result.contentId,valid.contentId);assert.equal(result.version,'v1');assert.equal(Object.isFrozen(result),true);});
test('rejects invalid identity, version, checksum and object namespace',()=>{for(const patch of [{contentId:'../bad'},{version:'latest'},{checksumSha256:'not-a-hash'},{objectKey:'shared/package.h5p'}])assert.throws(()=>validateContentVersion({...valid,...patch}));});
test('rejects malformed dependency metadata',()=>{assert.throws(()=>validateContentVersion({...valid,dependencies:[{machineName:'H5P.MultiChoice',majorVersion:'1',minorVersion:16}]}));});
