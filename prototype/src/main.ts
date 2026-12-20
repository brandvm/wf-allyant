// Prototype entry. Mirrors the repo's src/index.ts: a manifest of run()
// calls, one module per file in src/modules/, each a no-op when its markup
// is absent, so modules move into the Webflow repo unchanged. Modules find
// their elements by data-* attributes, never by class.

import { initHomeHero } from './modules/home-hero';
import { initModals } from './modules/modal';
import { initModelScroll } from './modules/model-scroll';
import { initNav } from './modules/nav';
import { initLogoMarquee, initParallax, initStaggerScroll, initTitlePill, initWaveText } from './modules/scroll-effects';
import { initFeaturedSlider, initServices } from './modules/sliders';
import { initSmoothScroll, lenis } from './modules/smooth-scroll';
import { initStageTabs } from './modules/stage-tabs';
import { initStyleGuideNav } from './modules/style-guide-nav';
import { initVideoPlayer } from './modules/video-player';

function run(name: string, init: () => void) {
  try {
    init();
  } catch (error) {
    console.error(`[prototype] ${name} failed to initialize`, error);
  }
}

function boot() {
  document.documentElement.classList.remove('is-loading');
  run('year', () => document.querySelectorAll('[data-year]').forEach((el) => (el.textContent = String(new Date().getFullYear()))));
  run('style-guide-nav', initStyleGuideNav);
  run('smooth-scroll', initSmoothScroll);
  run('nav', initNav);
  // Pins first, in page order: each changes the positions below it.
  run('home-hero', initHomeHero);
  run('stage-tabs', initStageTabs);
  run('model-scroll', initModelScroll);
  run('wave-text', initWaveText);
  run('parallax', initParallax);
  run('stagger-scroll', initStaggerScroll);
  run('title-pill', initTitlePill);
  run('services', initServices);
  run('featured-slider', initFeaturedSlider);
  run('logo-marquee', initLogoMarquee);
  run('video-player', initVideoPlayer);
  run('modal', () => initModals(lenis));
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true });
} else {
  boot();
}
