import { requiredElement } from './required-element';
import { gsap } from 'gsap';
import { scrollPixel, watchWheel } from './section-scroll';

const selectors = '.stack-intro, .tech-row, .game-details, .contact';

export function enterHome(root: HTMLElement) {
  const intro = requiredElement(root, '#top .intro');
  const find = (selector: string) => intro.querySelectorAll<HTMLElement>(selector);
  return (
    gsap
      .timeline({
        defaults: { ease: 'power3.out', clearProps: 'opacity,transform', lazy: false },
      })
      .from(find('.letter'), {
        yPercent: 125,
        rotation: 6,
        duration: 0.68,
        stagger: 0.022,
      })
      .addLabel('nameComplete')
      .from(
        find('.lantern'),
        {
          scale: 0.92,
          opacity: 0,
          duration: 0.85,
        },
        0.08,
      )
      .from(
        find('.role, .prose, .actions'),
        {
          y: 20,
          opacity: 0,
          stagger: 0.07,
          duration: 0.55,
        },
        0.32,
      )
      .from(
        find('header'),
        {
          yPercent: -100,
          opacity: 0,
          duration: 0.72,
        },
        0.04,
      )
      .from(
        find('.hero-foot'),
        {
          yPercent: 100,
          opacity: 0,
          duration: 0.72,
        },
        0.46,
      )
      .from(root.querySelector('.reading-scale'), { opacity: 0, duration: 0.55 }, 0.58)
      .fromTo(
        find('.name-line .period'),
        { clipPath: 'circle(0%)' },
        {
          clipPath: 'circle(50%)',
          duration: 0.25,
          clearProps: 'clipPath',
        },
        'nameComplete',
      )
  );
}

function reveal(element: HTMLElement) {
  const animation = gsap.timeline({
    paused: true,
    defaults: { duration: 0.64, ease: 'power3.out', clearProps: 'opacity,transform' },
  });
  const find = (selector: string) => element.querySelectorAll<HTMLElement>(selector);

  if (element.matches('.tech-row')) {
    animation
      .from(find('dt'), { y: 12, opacity: 0 }, 0)
      .from(find('.tool-name'), { yPercent: 128, stagger: 0.055 }, 0);
    const separators = find('.stack-dot');
    if (separators.length) animation.from(separators, { scale: 0, stagger: 0.055 }, 0.1);
  } else if (element.matches('.stack-intro')) {
    animation
      .from(find('.eyebrow, h2, p'), { y: 24, opacity: 0, stagger: 0.07 }, 0)
      .from(find('.stack-dot'), { scale: 0 }, 0.22);
  } else {
    animation.from(
      find(':scope > div:first-child > *, :scope > dl > div'),
      { opacity: 0, y: 25, stagger: 0.055 },
      0,
    );
  }
  return animation;
}

export function wipeProgress(distance: number, range: number) {
  const progress = gsap.utils.clamp(0, 1, distance / Math.max(1, range));
  return {
    scale: Math.min(1, 2 * progress),
    wave: Math.max(0, 2 * progress - 1),
    covered: progress >= 0.5,
  };
}

export function watchHero(root: HTMLElement, entrance?: gsap.core.Timeline) {
  const landing = requiredElement(root, '#top');
  const intro = requiredElement(landing, '.intro');
  const dot = requiredElement(intro, '.name-line .period');
  const wipe = requiredElement(root, '.project-wipe');
  const circle = requiredElement(wipe, 'span');
  const wave = requiredElement(wipe, 'svg');
  const projects = requiredElement(root, '#projects');
  const track = projects.querySelector<HTMLElement>('.project-track');
  let range = 0;
  let galleryEnd = 0;
  let overflow = 0;
  let beyondCover = false;
  let lastScroll = 0;
  let navigating = false;
  let autoplay: { timeline: gsap.core.Timeline; direction: number } | undefined;
  const cancelTransition = () => {
    autoplay?.timeline.kill();
    autoplay = undefined;
    lastScroll = scrollPixel(window.scrollY);
  };
  const playTransition = (distance: number, direction: number) => {
    const returning = direction < 0;
    if (
      returning
        ? distance <= overflow || distance > range + 1
        : distance < overflow || distance >= range
    )
      return false;
    const { scale, wave } = wipeProgress(distance - overflow, range - overflow);
    const progress = { position: scale + wave, offset: 1 };
    const timeline = gsap.timeline({
      defaults: { ease: 'power2.inOut' },
      onUpdate: () => {
        const top = overflow * progress.offset + (progress.position * (range - overflow)) / 2;
        window.scrollTo({ top, behavior: 'instant' });
      },
      onComplete: () => {
        autoplay = undefined;
      },
    });
    autoplay = { timeline, direction };
    const circleDuration = 0.64;
    const waveDuration = 0.78;
    if (returning) {
      if (wave > 0) timeline.to(progress, { position: 1, duration: waveDuration * wave });
      timeline.to(progress, { position: 0, duration: circleDuration * scale });
      if (overflow > 0)
        timeline.to(progress, { offset: 0, duration: Math.min(0.4, overflow / innerHeight) });
    } else {
      if (scale < 1) timeline.to(progress, { position: 1, duration: circleDuration * (1 - scale) });
      timeline.to(progress, { position: 2, duration: waveDuration * (1 - wave) });
    }
    return true;
  };
  const measureCircle = () => {
    const rect = dot.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const side = wipe.clientWidth || innerWidth;
    const height = wipe.clientHeight || innerHeight;
    const diameter = 2 * Math.hypot(Math.max(x, side - x), Math.max(y, height - y)) + 2;
    return { x, y, side, diameter, width: rect.width };
  };
  let bounds: ReturnType<typeof measureCircle> | undefined;
  const paint = (event?: Event, distance = scrollPixel(window.scrollY)) => {
    const direction = Math.sign(distance - lastScroll);
    lastScroll = distance;
    const pastIndex = distance > range + 1;
    if (beyondCover && pastIndex) return;
    beyondCover = pastIndex;
    const { scale, wave: lift, covered } = wipeProgress(distance - overflow, range - overflow);
    if (!scale || covered) bounds = undefined;
    else if (!bounds?.width) bounds = measureCircle();
    if (distance > 0 && entrance) {
      entrance.progress(1);
      entrance = undefined;
    }
    if (
      event &&
      direction &&
      scale > 0 &&
      lift < 1 &&
      !navigating &&
      !autoplay &&
      !document.documentElement.classList.contains('gliding')
    ) {
      playTransition(distance, direction);
    }
    document.documentElement.classList.toggle('scrolling-cover', !pastIndex);
    intro.style.setProperty('--expansion', String(scale));
    intro.style.visibility = covered ? 'hidden' : '';
    projects.classList.toggle('holding', covered && lift < 1);
    wipe.classList.toggle('revealing', covered);
    wipe.style.visibility = scale && lift < 1 ? 'visible' : '';
    if (covered) {
      wave.style.transform = `translate3d(${-33 * lift}%, ${-100 * lift}%, 0)`;
      return;
    }
    if (!bounds) {
      intro.style.removeProperty('--push');
      return;
    }

    const { x, y, width, side, diameter } = bounds;
    const growth = (diameter - width) * scale;
    intro.style.setProperty('--push', growth / 2 + 'px');
    const ratio = (width + growth) / side;
    circle.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%) scale(${ratio})`;
  };
  const measure = () => {
    const rect = projects.getBoundingClientRect();
    let distance = scrollPixel(window.scrollY);
    const top = rect.top + window.scrollY;
    const viewport = innerHeight;
    overflow = Math.max(0, intro.offsetHeight - viewport);
    bounds = undefined;
    const previous = range;
    const inGallery = previous > 0 && lastScroll >= previous - 1 && lastScroll <= galleryEnd + 1;
    range = scrollPixel(top);
    galleryEnd = range + Math.max(0, rect.height - viewport);
    if (
      inGallery &&
      range !== previous &&
      !autoplay &&
      !document.documentElement.classList.contains('gliding')
    ) {
      const offset = Math.max(0, lastScroll - previous);
      window.scrollTo({ top: Math.min(range + offset, galleryEnd), behavior: 'instant' });
      distance = scrollPixel(window.scrollY);
    }
    intro.style.top = -overflow + 'px';
    projects.style.setProperty('--wave-offset', top - range + 'px');
    projects.style.setProperty('--wave-travel', Math.ceil((range - overflow) / 2) + 'px');
    beyondCover = false;
    paint(undefined, distance);
  };
  landing.classList.add('pinned');
  const observer = new ResizeObserver(measure);
  observer.observe(intro);
  observer.observe(dot);
  measure();
  const stopWheel = watchWheel(root, {
    start: playTransition,
    direction: () => autoplay?.direction ?? 0,
    cancel: cancelTransition,
  });
  const onAnchor = () => {
    cancelTransition();
    navigating = true;
  };
  const resume = () => {
    navigating = false;
  };
  const listeners = new AbortController();
  const { signal } = listeners;
  let touch: Touch | undefined;
  let captured = false;
  root.addEventListener(
    'touchstart',
    (event) => {
      const inNotice = event.target instanceof Element && event.target.closest('privacy-choices');
      touch = !inNotice && event.touches.length === 1 ? event.touches[0] : undefined;
      captured = false;
    },
    { capture: true, passive: true, signal },
  );
  root.addEventListener(
    'touchmove',
    (event) => {
      if (!touch || !event.cancelable || event.touches.length !== 1) return;
      if (captured) {
        event.preventDefault();
        return;
      }
      const current = event.touches[0];
      if (!current) return;
      const dy = touch.clientY - current.clientY;
      const dx = touch.clientX - current.clientX;
      if (Math.abs(dy) <= Math.abs(dx) || (dy < 0 && track?.scrollLeft)) {
        touch = undefined;
        return;
      }
      if (!autoplay && playTransition(scrollPixel(scrollY), Math.sign(dy))) {
        captured = true;
        event.preventDefault();
      }
    },
    { capture: true, passive: false, signal },
  );
  root.addEventListener(
    'click',
    (event) => {
      if (
        !event.defaultPrevented &&
        event.target instanceof Element &&
        event.target.closest('a[href*="#"]')
      )
        onAnchor();
    },
    { signal },
  );
  window.addEventListener('hashchange', onAnchor, { signal });
  document.addEventListener('scrollend', resume, { signal });
  window.addEventListener('wheel', resume, { passive: true, signal });
  window.addEventListener('touchstart', resume, { passive: true, signal });
  window.addEventListener(
    'keydown',
    (event) => {
      navigating = event.key === 'End' || event.key === 'Tab';
    },
    { signal },
  );
  window.addEventListener('resize', measure, { signal });
  window.addEventListener('scroll', paint, { passive: true, signal });
  return () => {
    cancelTransition();
    stopWheel();
    listeners.abort();
    observer.disconnect();
    landing.classList.remove('pinned');
    projects.classList.remove('holding');
    projects.style.removeProperty('--wave-travel');
    projects.style.removeProperty('--wave-offset');
    document.documentElement.classList.remove('scrolling-cover');
    intro.style.removeProperty('top');
    intro.style.removeProperty('--expansion');
    intro.style.removeProperty('--push');
    intro.style.removeProperty('visibility');
    wipe.style.removeProperty('visibility');
    wipe.classList.remove('revealing');
    wave.style.removeProperty('transform');
    circle.style.removeProperty('transform');
  };
}

export function observeReveals(root: HTMLElement) {
  const entrance = enterHome(root);
  const stopHero = watchHero(root, entrance);
  const effects = new Map<Element, gsap.core.Timeline>();
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        effects.get(target)?.play();
      }
    },
    { rootMargin: '0px 0px -28px' },
  );

  root.querySelectorAll<HTMLElement>(selectors).forEach((group) => {
    effects.set(group, reveal(group));
    observer.observe(group);
  });

  const showFocused = ({ target }: FocusEvent) => {
    if (!(target instanceof Element)) return;
    if (target.closest('.intro')) entrance.progress(1);
    const group = target.closest(selectors);
    if (group) effects.get(group)?.progress(1);
  };
  root.addEventListener('focusin', showFocused);
  return () => {
    stopHero();
    observer.disconnect();
    root.removeEventListener('focusin', showFocused);
  };
}
