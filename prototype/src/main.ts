// Prototype entry. Mirrors the repo's src/index.ts: a manifest of modules,
// one file each in src/modules/, each a no-op when its markup is absent, so
// modules move into the Webflow repo unchanged. Modules find their elements
// by data-* attributes, never by class.
//
// Global modules run once per visit; page modules run again on every page
// the transition swaps in and are torn down when it leaves (pages.ts).

import { initAccordion } from './modules/accordion';
import { initCompany } from './modules/company';
import { initContact } from './modules/contact';
import { initDotField } from './modules/dot-field';
import { initHideIfEmpty } from './modules/hide-if-empty';
import { initHomeHero } from './modules/home-hero';
import { initInsights } from './modules/insights';
import { initModals } from './modules/modal';
import { initModelScroll } from './modules/model-scroll';
import { closeNavMenu, initNav, refreshNav } from './modules/nav';
import { initOurApproach } from './modules/our-approach';
import { definePages } from './modules/pages';
import { initProjects } from './modules/projects';
import { initLogoMarquee, initParallax, initStaggerScroll, initTitlePill, initWaveText } from './modules/scroll-effects';
import { initService } from './modules/service';
import { initFeaturedSlider, initServices } from './modules/sliders';
import { initSmoothScroll, lenis } from './modules/smooth-scroll';
import { initStageTabs } from './modules/stage-tabs';
import { initStyleGuideNav } from './modules/style-guide-nav';
import { initTransition } from './modules/transition';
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
  document.documentElement.classList.add('has-js'); // CSS that hides needs it
  run('style-guide-nav', initStyleGuideNav);
  run('smooth-scroll', initSmoothScroll);
  run('nav', initNav);

  const pages = definePages([
    ['year', () => document.querySelectorAll('[data-year]').forEach((el) => (el.textContent = String(new Date().getFullYear())))],
    ['hide-if-empty', initHideIfEmpty],
    ['accordion', initAccordion],
    ['home-hero', initHomeHero],
    ['stage-tabs', initStageTabs],
    ['model-scroll', initModelScroll],
    ['our-approach', initOurApproach],
    ['service', initService],
    ['projects', initProjects],
    ['company', initCompany],
    ['insights', initInsights],
    ['contact', initContact],
    ['dot-field', initDotField],
    ['wave-text', initWaveText],
    ['parallax', initParallax],
    ['stagger-scroll', initStaggerScroll],
    ['title-pill', initTitlePill],
    ['services', initServices],
    ['featured-slider', initFeaturedSlider],
    ['logo-marquee', initLogoMarquee],
    ['video-player', initVideoPlayer],
    ['modal', () => initModals(lenis)],
  ]);
  pages.initPage();

  run('transition', () => {
    initTransition({
      ...pages,
      lenis,
      beforeLeave: closeNavMenu,
      afterSwap: () => {
        const target = location.hash ? document.getElementById(location.hash.slice(1)) : null;
        if (target && lenis) lenis.scrollTo(target, { immediate: true });
        else target?.scrollIntoView();
        refreshNav();
      },
    });
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true });
} else {
  boot();
}
