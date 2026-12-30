import test from 'node:test';
import assert from 'node:assert/strict';
import {withTemporaryFile} from '../utils/tempFile.mjs';
import {classifyPhoto,photoLimit} from '../utils/photoPolicy.mjs';
test('temporary file removed after success, cancellation or partial download error',async()=>{
 const paths=[],remove=async path=>paths.push(path);
 assert.equal(await withTemporaryFile('x',remove,async()=>42),42);
 await assert.rejects(withTemporaryFile('y',remove,async()=>{throw Error('write failed');}),/write failed/);
 await withTemporaryFile('z',remove,async()=>undefined);
 assert.deepEqual(paths,['x','y','z']);
});
test('photo limits and content signatures verified, wrong MIME rejected',()=>{
 const png=Uint8Array.from([137,80,78,71,13,10,26,10,0]);
 assert.equal(classifyPhoto(png,'image/png').mimeType,'image/png');
 assert.equal(classifyPhoto(Uint8Array.from([255,216,255,1]),'image/jpeg').extension,'jpg');
 assert.throws(()=>classifyPhoto(png,'image/jpeg'));
 assert.throws(()=>classifyPhoto(new Uint8Array([37,80,68,70]),'application/pdf'));
 assert.throws(()=>classifyPhoto(new Uint8Array(photoLimit+1)));
});
