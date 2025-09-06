import cache from './cache';
import fetch from './fetch';

import { FetchOptions } from './fetch';      // FetchOptions is exported from fetch.ts

// Define a new interface that extends FetchOptions and adds the cache property
interface GetOptions extends FetchOptions {
  cache?: {
    maxAge?: number;
  };
}

export default async function get(options: GetOptions): Promise<string | number | null> {
  options = options ?? {};
  const { provider, currencies } = options;
  const key = JSON.stringify({ provider, currencies });

  const fromCache = cache.get<string | number | null>(key, options.cache);
  if (fromCache) {
    return fromCache;
  }

  const fromProvider = await fetch(options);
  if (fromProvider) {
    cache.set(key, fromProvider);
  }
  return fromProvider;
}
