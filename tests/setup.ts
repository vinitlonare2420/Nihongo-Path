import 'fake-indexeddb/auto';
import type {} from '@testing-library/jest-dom/vitest';
import * as matchers from '@testing-library/jest-dom/matchers';
import { cleanup, configure } from '@testing-library/react';
import { afterEach, beforeAll, expect, vi } from 'vitest';

expect.extend(matchers);
configure({ asyncUtilTimeout: 4000 });

function createMemoryStorage(): Storage {
  let store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store = new Map<string, string>();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
}

beforeAll(() => {
  if (typeof window !== 'undefined') {
    if (!window.localStorage || typeof window.localStorage.clear !== 'function') {
      const memoryStorage = createMemoryStorage();
      Object.defineProperty(window, 'localStorage', {
        configurable: true,
        writable: true,
        value: memoryStorage,
      });
      Object.defineProperty(globalThis, 'localStorage', {
        configurable: true,
        writable: true,
        value: memoryStorage,
      });
    }

    if (typeof window.matchMedia !== 'function') {
      Object.defineProperty(window, 'matchMedia', {
        writable: true,
        value: vi.fn().mockImplementation((query: string) => ({
          matches: false,
          media: query,
          onchange: null,
          addListener: vi.fn(),
          removeListener: vi.fn(),
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
          dispatchEvent: vi.fn(),
        })),
      });
    }
  }
});

afterEach(() => {
  cleanup();
  window.localStorage?.clear();
  document.documentElement.classList.remove('dark');
  delete document.documentElement.dataset.theme;
});
