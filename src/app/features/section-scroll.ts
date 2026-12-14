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

export function watchWheel(root: HTMLElement) {
  const projects = root.querySelector<HTMLElement>('#projects')!;
  const sections = Array.from(root.querySelectorAll<HTMLElement>(
    '.story, #tech-stack, #valorant, #contact'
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
    const index = scrollPixel(projects.getBoundingClientRect().top + scrollY);
    const current = scrollPixel(scrollY);
    const remaining = index - current;
    const unit = event.deltaMode === 2 ? innerHeight : event.deltaMode === 1 ? 16 : 1;
    const step = event.deltaY * unit;
    if (remaining > 0 || (sign < 0 && remaining >= -1)) {
      moved = true;
      if (destination === null && event.deltaMode === 0 && Math.abs(step) < 32 &&
          step < remaining) return;
      event.preventDefault();
      const next = gsap.utils.clamp(0, index, (destination ?? current) + step);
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
    const points = stops();
    if (sign < 0) points.reverse();
    const top = points.find(y => sign * (y - scrollY) > 2);
    if (top === undefined) return;
    moved = true;
    window.scrollTo({ top, behavior: 'smooth' });
  };
  window.addEventListener('wheel', wheel, { passive: false });
  const interrupts = ['pointerdown', 'keydown', 'resize', 'hashchange'];
  for (const event of interrupts) window.addEventListener(event, cancelGlide);
  return () => {
    window.removeEventListener('wheel', wheel);
    for (const event of interrupts) window.removeEventListener(event, cancelGlide);
    glide.tween.kill();
  };
}
