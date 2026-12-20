// One shared GSAP: every module imports from here, so they share the ticker
// that drives Lenis. Recipe: webflow-build recipes/smooth-scroll.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

gsap.registerPlugin(ScrollTrigger, SplitText);

/** Read at call time: the setting can change while the page is open. */
export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export { gsap, ScrollTrigger, SplitText };
