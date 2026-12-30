import { vi } from 'vitest';

// Recent Node versions define their own web storage, which hides the jsdom
// one and does not work without a backing file. Use jsdom's.
const { jsdom } = globalThis as unknown as {
  jsdom: { window: { localStorage: Storage; sessionStorage: Storage } };
};
for (const name of ['localStorage', 'sessionStorage'] as const) {
  Object.defineProperty(globalThis, name, {
    value: jsdom.window[name],
    configurable: true,
  });
}

// jsdom has no layout; the toasts and Radix expect these.
window.matchMedia = (query) =>
  ({
    matches: false,
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    addListener: () => undefined,
    removeListener: () => undefined,
  }) as unknown as MediaQueryList;
Element.prototype.scrollIntoView = () => undefined;
globalThis.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

// pdf.js needs a real browser.
vi.mock('@/components/PdfViewer', () => ({ PdfViewer: () => null }));
