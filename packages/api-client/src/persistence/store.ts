import { createSeedDatabase } from './seed.ts';
import { DATABASE_KEY, type DemoDatabase } from './database.ts';

export interface DemoStore {
  load(): Promise<DemoDatabase>;
  save(database: DemoDatabase): void;
  subscribe(listener: () => void): () => void;
  reset(now: Date): Promise<DemoDatabase>;
}

type StorageAdapter = {
  get(key: string): string | null;
  set(key: string, value: string): void;
};

export function createMemoryStore(
  now: () => Date = () => new Date(),
): DemoStore {
  let cache: DemoDatabase | null = null;
  let loading: Promise<DemoDatabase> | null = null;
  const listeners = new Set<() => void>();

  async function load(): Promise<DemoDatabase> {
    if (cache) return structuredClone(cache);
    loading ??= createSeedDatabase(now()).then((database) => {
      cache = database;
      return structuredClone(database);
    });
    return loading;
  }

  return {
    load,
    save(database) {
      cache = structuredClone(database);
      for (const listener of listeners) listener();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    async reset(resetAt) {
      cache = await createSeedDatabase(resetAt);
      loading = Promise.resolve(structuredClone(cache));
      for (const listener of listeners) listener();
      return structuredClone(cache);
    },
  };
}

export function createBrowserStore(
  now: () => Date = () => new Date(),
): DemoStore {
  const listeners = new Set<() => void>();
  let cache: DemoDatabase | null = null;
  let loading: Promise<DemoDatabase> | null = null;

  const adapter: StorageAdapter = {
    get: (key) => localStorage.getItem(key),
    set: (key, value) => localStorage.setItem(key, value),
  };

  window.addEventListener('storage', (event) => {
    if (event.key !== DATABASE_KEY) return;
    cache = event.newValue
      ? (JSON.parse(event.newValue) as DemoDatabase)
      : null;
    for (const listener of listeners) listener();
  });

  async function load(): Promise<DemoDatabase> {
    if (cache) return structuredClone(cache);
    loading ??= (async () => {
      const raw = adapter.get(DATABASE_KEY);
      if (raw) {
        cache = JSON.parse(raw) as DemoDatabase;
      } else {
        cache = await createSeedDatabase(now());
        adapter.set(DATABASE_KEY, JSON.stringify(cache));
      }
      return structuredClone(cache);
    })();
    return loading;
  }

  const store: DemoStore = {
    load,
    save(database) {
      cache = structuredClone(database);
      adapter.set(DATABASE_KEY, JSON.stringify(cache));
      for (const listener of listeners) listener();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    async reset(resetAt) {
      cache = await createSeedDatabase(resetAt);
      loading = Promise.resolve(structuredClone(cache));
      adapter.set(DATABASE_KEY, JSON.stringify(cache));
      for (const listener of listeners) listener();
      return structuredClone(cache);
    },
  };
  return store;
}
