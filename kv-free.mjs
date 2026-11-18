// Local-only check of this store's KV adapters against the Workers simulator.
// node --experimental-strip-types test/integration/kv-free.mjs  (Node 22.12+)
import assert from 'node:assert/strict';
import { Miniflare } from 'miniflare';
import { createKVStorage, scopedKey } from '../../src/features/storage/kv.ts';

const mf = new Miniflare({ modules: true, script: 'export default {fetch(){return new Response("OK")}}',
  compatibilityDate: '2026-07-20', kvNamespaces: ['SHOP_IMAGES','SHOP_FILES'] });
try {
  const imageNs = await mf.getKVNamespace('SHOP_IMAGES');
  const filesNs = await mf.getKVNamespace('SHOP_FILES');
  const images = createKVStorage(imageNs, 'images');
  const files = createKVStorage(filesNs, 'files');
  const mediaKey = 'media/local.png';
  const payload = new Uint8Array([137,80,78,71,13,10,26,10]);
  await images.put(mediaKey, payload.buffer, 'image/png');
  const image = await images.get(mediaKey);
  assert.equal(image.contentType, 'image/png');
  assert.deepEqual(new Uint8Array(await new Response(image.body).arrayBuffer()), payload);
  assert.equal(await files.get(mediaKey), null);
  const fileKey = `deliverables/asset/${'ঢাকা'.repeat(90)}.txt`;
  await files.put(fileKey, new TextEncoder().encode('download fixture').buffer, 'text/plain', { cacheControl:'private, no-store' });
  assert.equal(await new Response((await files.get(fileKey)).body).text(), 'download fixture');
  const rawKey = await scopedKey('files',fileKey);
  assert.ok(new TextEncoder().encode(rawKey).length <= 512);
  const raw = await filesNs.getWithMetadata(rawKey, 'text');
  assert.equal(raw.metadata.cacheControl,'private, no-store');
  assert.equal(await images.get(fileKey), null);
  assert.equal(await createKVStorage(filesNs, 'images').get(fileKey), null);
  await images.delete(mediaKey);
  assert.equal(await images.get(mediaKey), null);
  await files.delete(fileKey);
  assert.equal(await files.get(fileKey), null);
  console.log('PASS — KV binary round-trip, MIME, private download, scope separation, long key and delete');
} finally { await mf.dispose(); }
