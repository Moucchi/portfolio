import { smoothScroll } from './smooth-scroll';

export function watchPageSwipes(
  root: HTMLElement,
  projects: HTMLElement,
  track: HTMLElement,
  nextSection: (sign: number) => number | undefined,
) {
  let start: Touch | undefined;
  let target: { top: number; left?: number } | undefined;
  let delta = 0;
  const begin = (event: TouchEvent) => {
    target = undefined;
    const inNotice = event.target instanceof Element && event.target.closest('privacy-choices');
    start =
      !inNotice && event.touches.length === 1 && !projects.classList.contains('holding')
        ? event.touches[0]
        : undefined;
  };
  const move = (event: TouchEvent) => {
    if (!start || event.defaultPrevented || !event.cancelable || event.touches.length !== 1) {
      start = undefined;
      return;
    }
    const touch = event.touches[0];
    if (!touch) return;
    delta = start.clientY - touch.clientY;
    if (!target && Math.abs(delta) <= Math.abs(start.clientX - touch.clientX)) {
      start = undefined;
      return;
    }
    const rect = projects.getBoundingClientRect();
    const top = rect.top + window.scrollY;
    const bottom = Math.max(top, top + rect.height - innerHeight);
    const sign = Math.sign(delta);
    const width = track.clientWidth;
    if (rect.top > 2 || !width) {
      start = undefined;
      return;
    }
    const index = Math.round(track.scrollLeft / width);
    const edge = sign > 0 ? bottom : top;
    const inProjects = window.scrollY <= bottom + 2;
    if (inProjects && sign * (edge - window.scrollY) > 2) {
      const step = window.scrollY + sign * innerHeight * 0.8;
      target = { top: Math.max(top, Math.min(bottom, step)), left: index * width };
    } else if (inProjects && index + sign >= 0 && index + sign < track.childElementCount) {
      target = { top: sign > 0 ? top : bottom, left: (index + sign) * width };
    } else {
      const destination = nextSection(sign) ?? (inProjects && sign < 0 ? 0 : undefined);
      if (
        destination === undefined ||
        !window.matchMedia('(prefers-reduced-motion: no-preference)').matches
      ) {
        start = undefined;
        return;
      }
      target = { top: destination };
    }
    event.preventDefault();
  };
  const end = () => {
    if (start && target && Math.abs(delta) >= 28) {
      smoothScroll(document.documentElement, target.top);
      if (target.left !== undefined) smoothScroll(track, target.left);
    }
    start = undefined;
  };
  const cancel = () => {
    start = undefined;
  };
  const events = new AbortController();
  const { signal } = events;
  root.addEventListener('touchstart', begin, { passive: true, signal });
  root.addEventListener('touchmove', move, { passive: false, signal });
  root.addEventListener('touchend', end, { signal });
  root.addEventListener('touchcancel', cancel, { signal });
  return () => events.abort();
}
