import { requiredElement } from './required-element';
import { sectionStops } from './section-scroll';
import { smoothScroll } from './smooth-scroll';

type Stop = { y: number; bottom?: number; slide?: number; name: string };

export function readingPosition(points: readonly Stop[], y: number, slide: number) {
  if (!points.length) return 0;
  const first = points.findIndex((point) => point.slide === 0);
  const gallery = points[first];
  if (gallery && y >= gallery.y - 1 && y <= (gallery.bottom ?? gallery.y) + 1) {
    return Math.max(first, Math.min(points.length - 1, first + slide));
  }
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const next = points[i];
    if (!prev || !next || y > next.y) continue;
    const start = prev.bottom ?? prev.y;
    return i - 1 + Math.max(0, (y - start) / Math.max(1, next.y - start));
  }
  return points.length - 1;
}

export function watchReadingScale(root: HTMLElement) {
  const scale = requiredElement(root, '.reading-scale');
  const input = requiredElement(scale, 'input');
  const track = requiredElement(root, '.project-track');
  const sections = root.querySelectorAll<HTMLElement>(
    '#projects, #tech-stack, #valorant, #contact',
  );
  let points: Stop[] = [];
  let pending = 0;
  let trackWidth = 1;
  let slide = 0;
  const update = () => {
    pending = 0;
    if (!points.length) return;
    const progress = readingPosition(points, window.scrollY, slide);
    const nearest = Math.round(progress);
    scale.style.setProperty('--progress', String(progress / Math.max(1, points.length - 1)));
    if (input.valueAsNumber !== nearest) input.valueAsNumber = nearest;
    const name = points[nearest]?.name;
    if (!name) return;
    if (input.getAttribute('aria-valuetext') !== name) input.setAttribute('aria-valuetext', name);
  };
  const schedule = () => {
    if (!pending) pending = requestAnimationFrame(update);
  };
  const onSlide = () => {
    slide = track.scrollLeft / trackWidth;
    schedule();
  };
  const measure = () => {
    trackWidth = Math.max(1, track.clientWidth);
    slide = track.scrollLeft / trackWidth;
    const end = Math.max(0, document.documentElement.scrollHeight - innerHeight);
    points = [{ y: 0, name: 'Moucchi' }];
    for (const section of sections) {
      const rect = section.getBoundingClientRect();
      const top = Math.min(end, rect.top + window.scrollY);
      if (section.id === 'projects') {
        const bottom = top + Math.max(0, rect.height - innerHeight);
        Array.from(track.children).forEach((item, slide) =>
          points.push({ y: top, bottom, slide, name: item.id }),
        );
      } else {
        const name = section.querySelector('h2')?.textContent?.trim() || section.id;
        for (const y of sectionStops(
          top,
          Math.min(end + innerHeight, top + rect.height),
          innerHeight,
        )) {
          points.push({ y, name });
        }
      }
    }
    if (end > (points.at(-1)?.y ?? 0) + 2) points.push({ y: end, name: 'Contact' });
    input.max = String(points.length - 1);
    schedule();
  };
  const seek = () => {
    const point = points[input.valueAsNumber];
    if (!point) return;
    if (point.slide !== undefined || point.y === 0) {
      smoothScroll(track, (point.slide ?? 0) * trackWidth);
    }
    smoothScroll(document.documentElement, point.y);
  };
  const keydown = (event: KeyboardEvent) => {
    const delta = ['ArrowDown', 'ArrowRight', 'PageDown'].includes(event.key)
      ? 1
      : ['ArrowUp', 'ArrowLeft', 'PageUp'].includes(event.key)
        ? -1
        : 0;
    if (!delta) return;
    event.preventDefault();
    input.valueAsNumber += delta;
    seek();
  };
  const observer = new ResizeObserver(measure);
  observer.observe(root);
  observer.observe(track);
  sections.forEach((section) => observer.observe(section));
  window.addEventListener('resize', measure);
  window.addEventListener('scroll', schedule, { passive: true });
  track.addEventListener('scroll', onSlide, { passive: true });
  input.addEventListener('input', seek);
  input.addEventListener('keydown', keydown);
  return () => {
    observer.disconnect();
    window.removeEventListener('resize', measure);
    window.removeEventListener('scroll', schedule);
    track.removeEventListener('scroll', onSlide);
    input.removeEventListener('input', seek);
    input.removeEventListener('keydown', keydown);
    cancelAnimationFrame(pending);
  };
}
