import type { KVNamespace } from '@cloudflare/workers-types';
import type { StorageProvider } from './provider';

export type ObjectSpace = 'images' | 'files';
type ObjectHeaders = { contentType: string; cacheControl: string };
const utf8 = new TextEncoder();

/** The prefix is chosen by the SERVER, never the URL. Even accidentally
 * binding both names to one namespace cannot serve a paid file as an image.
 * A distinct hash form preserves long UTF-8 names beyond KV's 512-byte key limit. */
export async function scopedKey(space: ObjectSpace, logicalKey: string): Promise<string> {
  const plain = `${space}:k:${logicalKey}`;
  const bytes = utf8.encode(plain);
  if (bytes.byteLength <= 512) return plain;
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return `${space}:h:${Array.from(digest, (x) => x.toString(16).padStart(2, '0')).join('')}`;
}

/** Binary KV, not base64. The existing upload validators still apply (5 MiB
 * images / 25 MiB deliverables). The HTTP routes, NOT KV, control caching and
 * check paid-order entitlements before opening a download. Never set expiry. */
export function createKVStorage(kv: KVNamespace, space: ObjectSpace): StorageProvider {
  return {
    async put(key, bytes, contentType, options) {
      const cacheControl = space === 'files' ? 'private, no-store'
        : options?.cacheControl ?? 'public, max-age=31536000, immutable';
      await kv.put(await scopedKey(space, key), bytes, { metadata: { contentType, cacheControl } });
    },
    async get(key) {
      const { value, metadata } = await kv.getWithMetadata<ObjectHeaders>(await scopedKey(space, key), 'stream');
      if (value === null) return null;
      return { body: value as unknown as ReadableStream, contentType: metadata?.contentType ?? 'application/octet-stream' };
    },
    async delete(key) {
      await kv.delete(await scopedKey(space, key));
    },
  };
}
