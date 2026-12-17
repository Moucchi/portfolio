import { gsap } from 'gsap';
import { ScrollToPlugin } from 'gsap/ScrollToPlugin';

gsap.registerPlugin(ScrollToPlugin);

const motions = new WeakMap<HTMLElement, gsap.core.Tween>();

export function stopScroll(element: HTMLElement) {
  motions.get(element)?.kill();
}

export function smoothScroll(element: HTMLElement, offset: number) {
  const vertical = element === document.documentElement;
  const start = vertical ? window.scrollY : element.scrollLeft;
  stopScroll(element);
  if (!window.matchMedia?.('(prefers-reduced-motion: no-preference)').matches) {
    if (vertical) window.scrollTo({ top: offset, behavior: 'instant' });
    else element.scrollTo({ left: offset });
    return;
  }
  const distance = Math.abs(offset - start);
  if (distance < 0.5) return;
  element.classList.add('gliding');
  const release = () => {
    element.classList.remove('gliding');
    motions.delete(element);
  };
  const tween = gsap.to(element, {
    scrollTo: vertical ? { y: offset, autoKill: true } : { x: offset, autoKill: true },
    duration: vertical ? Math.min(0.95, 0.38 + (0.22 * distance) / innerHeight) : 0.54,
    ease: 'power2.inOut',
    onComplete: release,
    onInterrupt: release,
  });
  motions.set(element, tween);
}
