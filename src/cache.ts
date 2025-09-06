interface CacheItem<T> {
  data: T;
  timestamp: number;
}

interface CacheOptions {
  maxAge?: number;
}

let map = new Map<string, string>(); // Storing stringified JSON

const cache = {
  get: function<T>(key: string, options?: CacheOptions): T | null {
    options = Object.assign({}, {
      maxAge: 5 * 60 * 1000, // 5 minutes
    }, options ?? {});

    let data: T | null = null;
    const value = map.get(key);

    if (value) {
      try {
        const item: CacheItem<T> = JSON.parse(value);
        data = item.data;

        if (options.maxAge) {
          const { timestamp } = item;
          const expired = timestamp < Date.now() - (options.maxAge);
          if (expired) {
            data = null;
            map.delete(key);
          }
        }
      } catch (e) {
        // Handle potential parsing errors for malformed cached items
        data = null;
        map.delete(key);
      }
    }
    return data;
  },

  set: function<T>(key: string, data: T): T {
    const timestamp = Date.now();
    const item: CacheItem<T> = { data, timestamp };
    const value = JSON.stringify(item);
    map.set(key, value);
    return data;
  },

  // Added for completeness/testing, not in original JS
  clear: function(): void {
    map.clear();
  },

  delete: function(key: string): boolean {
    return map.delete(key);
  },
};

export default cache;
