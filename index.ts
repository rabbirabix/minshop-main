import { env } from 'cloudflare:workers';
import type { StorageProvider } from './provider';
import { createKVStorage, type ObjectSpace } from './kv';
import { createR2Storage } from './r2';

export type { StorageProvider } from './provider';

function store(space: ObjectSpace): StorageProvider {
  if (env.SHOP_IMAGES || env.SHOP_FILES) {
    if (!env.SHOP_IMAGES || !env.SHOP_FILES) {
      throw new Error('Configure both SHOP_IMAGES and SHOP_FILES as Workers KV namespaces.');
    }
    return createKVStorage(space === 'images' ? env.SHOP_IMAGES : env.SHOP_FILES, space);
  }
  // Compatibility for pre-existing, explicitly R2-bound installations and
  // upstream's isolated CI fixtures. This never creates a resource or uses a
  // network API to provision one. The rabix-style config has NO R2 bindings.
  const bucket = space === 'images' ? env.BUCKET : env.FILES;
  if (!bucket) throw new Error('No file storage binding: check the free deployment guide.');
  return createR2Storage(bucket);
}

export const getStorage = (): StorageProvider => store('images');
export const getFileStorage = (): StorageProvider => store('files');
