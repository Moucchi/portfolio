import { gsap } from 'gsap';

export function sectionStops(top: number, bottom: number, height: number) {
  const stops = [top];
  const last = bottom - height;
  const stride = Math.max(1, height * .85);
  for (let y = top + stride; y < last - 48; y += stride) stops.push(y);
  if (last > top + 48) stops.push(last);
  return stops;
}

export function scrollPixel(y: number) {
  const ratio = window.devicePixelRatio || 1;
  return Math.round(y * ratio) / ratio;
}

export function stepProject(track: HTMLElement, direction: number) {
  const width = track.clientWidth;
  if (!width) return false;
  const next = Math.round(track.scrollLeft / width) + direction;
  if (next < 0 || next >= track.childElementCount) return false;
  track.scrollTo({ left: next * width });
  return true;
}

export function watchProjectNavigation(root: HTMLElement) {
  const track = root.querySelector<HTMLElement>('.project-track')!;
  const projects = root.querySelector<HTMLElement>('#projects')!;
  const slides = Array.from(track.children);
  const restore = (initialLoad: boolean) => {
    const index = slides.findIndex(slide => '#' + slide.id === location.hash);
    if (index < 0 && location.hash !== '#projects') return;
    if (initialLoad || index >= 0) {
      window.scrollTo({ top: projects.getBoundingClientRect().top + scrollY, behavior: 'instant' });
    }
    track.scrollTo({ left: Math.max(0, index) * track.clientWidth, behavior: 'instant' });
  };
  const initial = window.requestAnimationFrame(() => {
    const section = root.querySelector<HTMLElement>('#tech-stack:target, #valorant:target, #contact:target');
    if (section) section.scrollIntoView({ behavior: 'instant' });
    else restore(true);
  });
  const onHistory = () => restore(false);
  const select = (event: MouseEvent) => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey ||
        event.shiftKey || event.button !== 0 || !(event.target instanceof Element)) return;
    const link = event.target.closest<HTMLAnchorElement>('.project-index a');
    if (!link) return;
    const index = slides.findIndex(slide => '#' + slide.id === link.hash);
    if (index < 0) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(history.state, '', link.href);
    track.scrollTo({ left: index * track.clientWidth });
  };
  const keydown = (event: KeyboardEvent) => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
        !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    const rect = projects.getBoundingClientRect();
    if (rect.top > 1 || rect.bottom < innerHeight / 2) return;
    event.preventDefault();
    stepProject(track, event.key === 'ArrowRight' ? 1 : -1);
  };
  window.addEventListener('keydown', keydown);
  window.addEventListener('popstate', onHistory);
  projects.addEventListener('click', select);
  return () => {
    window.cancelAnimationFrame(initial);
    window.removeEventListener('keydown', keydown);
    window.removeEventListener('popstate', onHistory);
    projects.removeEventListener('click', select);
  };
}

interface WaveControl {
  threshold(): number;
  playing(): boolean;
  cancel(): void;
}

export function watchWheel(root: HTMLElement, wave?: WaveControl) {
  const projects = root.querySelector<HTMLElement>('#projects')!;
  const track = projects.querySelector<HTMLElement>('.project-track');
  const sections = Array.from(root.querySelectorAll<HTMLElement>(
    '#projects, #tech-stack, #valorant, #contact'
  ));
  const stops = () => {
    const end = document.documentElement.scrollHeight - innerHeight;
    return [...sections.flatMap(section => {
      const rect = section.getBoundingClientRect();
      const margin = parseFloat(getComputedStyle(section).scrollMarginTop) || 0;
      const top = rect.top + scrollY - margin;
      return sectionStops(top, top + rect.height + margin, innerHeight);
    }).filter(y => y < end - 2), end];
  };

  const cursor = { y: 0 };
  let destination: number | null = null;
  const glide = gsap.quickTo(cursor, 'y', {
    duration: .26, ease: 'power2.out',
    onUpdate: () => {
      if (wave?.playing()) return cancelGlide();
      if (destination !== null) window.scrollTo({ top: cursor.y, behavior: 'instant' });
    },
    onComplete: () => { destination = null; },
  });
  const cancelGlide = () => {
    destination = null;
    glide.tween.pause();
  };

  let previous = 0;
  let direction = 0;
  let distance = 0;
  let moved = false;
  const wheel = (event: WheelEvent) => {
    if (!event.cancelable || event.defaultPrevented || event.ctrlKey || event.metaKey ||
        event.shiftKey || event.altKey || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
    const sign = Math.sign(event.deltaY);
    if (sign !== direction) cancelGlide();
    if (event.timeStamp - previous > 150 || sign !== direction) {
      distance = 0;
      moved = false;
    }
    previous = event.timeStamp;
    direction = sign;
    if (wave?.playing()) {
      cancelGlide();
      if (sign > 0) {
        moved = true;
        event.preventDefault();
        return;
      }
      wave.cancel();
    }
    const rect = projects.getBoundingClientRect();
    const index = scrollPixel(rect.top + scrollY);
    const current = scrollPixel(scrollY);
    const remaining = index - current;
    const unit = event.deltaMode === 2 ? innerHeight : event.deltaMode === 1 ? 16 : 1;
    const step = event.deltaY * unit;
    if (remaining > 0 || (sign < 0 && remaining >= -1 && !track?.scrollLeft)) {
      moved = true;
      if (destination === null && event.deltaMode === 0 && Math.abs(step) < 32 &&
          step < remaining) return;
      event.preventDefault();
      const threshold = wave?.threshold() ?? index;
      const limit = current < threshold ? threshold : index;
      const next = gsap.utils.clamp(0, limit, (destination ?? current) + step);
      if (next !== destination && next !== current) {
        destination = next;
        glide(next, current);
      }
      return;
    }
    event.preventDefault();
    if (moved) return;
    cancelGlide();
    distance += Math.abs(step);
    if (distance < 10) return;
    const atEdge = sign > 0 ? rect.bottom <= innerHeight + 2 : rect.top >= -2;
    const fits = rect.height <= innerHeight + 48 && rect.top >= -48;
    if (track && rect.bottom > 1 && rect.top <= 1 && (fits || atEdge) && stepProject(track, sign)) {
      moved = true;
      return;
    }
    const points = stops();
    if (sign < 0) points.reverse();
    const top = points.find(y => sign * (y - scrollY) > 2);
    if (top === undefined) return;
    moved = true;
    window.scrollTo({ top, behavior: 'smooth' });
  };
  window.addEventListener('wheel', wheel, { passive: false });
  const interrupt = (event: Event) => {
    cancelGlide();
    if (event.type === 'pointerdown' || event.type === 'hashchange' ||
        (event instanceof KeyboardEvent && ['Home', 'End', 'PageUp', 'PageDown', 'ArrowUp', 'ArrowDown', ' ', 'Tab'].includes(event.key))) {
      wave?.cancel();
    }
  };
  const interrupts = ['pointerdown', 'keydown', 'resize', 'hashchange'];
  for (const event of interrupts) window.addEventListener(event, interrupt);
  return () => {
    window.removeEventListener('wheel', wheel);
    for (const event of interrupts) window.removeEventListener(event, interrupt);
    glide.tween.kill();
  };
}
