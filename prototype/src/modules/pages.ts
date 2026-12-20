// Page modules with page transitions: they belong to one page's content,
// so they start again on every page Barba swaps in and are torn down when
// it leaves. Global modules (smooth scroll, nav, transition) run once in
// src/index.ts and never go through here.
// Recipe: webflow-build recipes/barba.
//
// What teardown covers, without any work in the modules:
// - GSAP: everything created while a module starts (tweens, timelines,
//   ScrollTriggers, gsap.matchMedia) is owned by one gsap.context and
//   reverted;
// - window and document listeners added while a module starts are
//   recorded and removed.
// - Allyant addition: gsap.ticker callbacks, ScrollTrigger events,
//   Intersection/Resize/MutationObservers, media-query listeners and
//   intervals started while a module starts are recorded and stopped too.
// Anything else (nodes appended outside the container, things started later
// from a callback) needs a cleanup: an init may return a function, and it is
// called on leave.
import { gsap, ScrollTrigger } from './gsap';

type Cleanup = () => void;
export type PageModule = [name: string, init: () => void | Cleanup];
export type PageHooks = { initPage: () => void; destroyPage: () => void };

type Recorded = [EventTarget, string, EventListenerOrEventListenerObject, boolean | AddEventListenerOptions | undefined];

export function definePages(modules: PageModule[], options: { onDestroy?: () => void } = {}): PageHooks {
  let context: gsap.Context | null = null;
  let cleanups: Cleanup[] = [];
  let listeners: Recorded[] = [];
  let stops: Cleanup[] = [];

  // Records what a module starts beyond GSAP's own context. Returns undo().
  function record(): Cleanup {
    const undo: Cleanup[] = [];
    const swap = <T extends object, K extends keyof T>(host: T, key: K, make: (own: T[K]) => T[K]) => {
      const own = host[key];
      host[key] = make(own);
      undo.push(() => { host[key] = own; });
    };
    swap(gsap.ticker, 'add', (own) => ((cb: gsap.TickerCallback, once?: boolean, first?: boolean) => {
      stops.push(() => gsap.ticker.remove(cb));
      return own.call(gsap.ticker, cb, once, first);
    }) as typeof own);
    swap(ScrollTrigger, 'addEventListener', (own) => ((type: 'refresh', cb: () => void) => {
      stops.push(() => ScrollTrigger.removeEventListener(type, cb));
      return own.call(ScrollTrigger, type, cb);
    }) as typeof own);
    swap(MediaQueryList.prototype, 'addEventListener', (own) => function (this: MediaQueryList, ...a: Parameters<typeof own>) {
      stops.push(() => this.removeEventListener(...(a as [string, EventListener])));
      return own.apply(this, a);
    } as typeof own);
    swap(window, 'setInterval', (own) => ((...a: Parameters<typeof own>) => {
      const id = own(...a);
      stops.push(() => clearInterval(id));
      return id;
    }) as typeof own);
    for (const key of ['IntersectionObserver', 'ResizeObserver', 'MutationObserver'] as const) {
      swap(window as unknown as Record<string, new (...a: never[]) => { disconnect: () => void }>, key, (Own) => class extends Own {
        constructor(...a: never[]) {
          super(...a);
          stops.push(() => this.disconnect());
        }
      });
    }
    return () => undo.forEach((fn) => fn());
  }

  function initPage() {
    const targets: EventTarget[] = [window, document];
    const originals = targets.map((t) => t.addEventListener);
    targets.forEach((t, i) => {
      t.addEventListener = function (this: EventTarget, type: string, listener: EventListenerOrEventListenerObject | null, opts?: boolean | AddEventListenerOptions) {
        if (listener) listeners.push([t, type, listener, opts]);
        return originals[i].call(this, type, listener, opts);
      } as typeof t.addEventListener;
    });
    const unrecord = record();
    try {
      context = gsap.context(() => {
        for (const [name, init] of modules) {
          try {
            const cleanup = init();
            if (typeof cleanup === 'function') cleanups.push(cleanup);
          } catch (error) {
            console.error(`[prototype] ${name} failed to initialize`, error);
          }
        }
      });
      // ScrollTrigger measures pins in the order modules create them, not
      // in page order: a pin created first but placed lower on the page is
      // measured without the spacer of the pin above it, and pins in the
      // wrong place. Sort by position, then measure top to bottom.
      ScrollTrigger.sort();
      ScrollTrigger.refresh();
    } finally {
      unrecord();
      targets.forEach((t, i) => (t.addEventListener = originals[i]));
    }
  }

  function destroyPage() {
    // Module cleanups first, newest first, while their nodes still exist.
    while (cleanups.length) {
      try {
        cleanups.pop()!();
      } catch (error) {
        console.error('[prototype] page cleanup failed', error);
      }
    }
    context?.revert();
    context = null;
    listeners.forEach(([t, type, listener, opts]) => t.removeEventListener(type, listener, opts));
    listeners = [];
    stops.forEach((stop) => stop());
    stops = [];
    options.onDestroy?.();
  }

  return { initPage, destroyPage };
}
