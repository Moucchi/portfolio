import { gsap } from 'gsap';
import { scrollPixel, watchWheel } from './section-scroll';

const selectors = '.stack-intro, .tech-row, .game-details, .contact';

export function enterHome(root: HTMLElement) {
  const intro = root.querySelector<HTMLElement>('#top .intro')!;
  const find = (selector: string) => intro.querySelectorAll<HTMLElement>(selector);
  return gsap.timeline({
    defaults: { ease: 'power3.out', clearProps: 'opacity,transform', lazy: false },
  })
    .from(find('.letter'), {
      yPercent: 125, rotation: 6, duration: .68, stagger: .022,
    })
    .addLabel('nameComplete')
    .from(find('.lantern'), {
      scale: .92, opacity: 0, duration: .85,
    }, .08)
    .from(find('.role, .prose, .actions'), {
      y: 20, opacity: 0, stagger: .07, duration: .55,
    }, .32)
    .from(find('header'), {
      yPercent: -100, opacity: 0, duration: .72,
    }, .04)
    .from(find('.hero-foot'), {
      yPercent: 100, opacity: 0, duration: .72,
    }, .46)
    .from(root.querySelector('.reading-scale'), { opacity: 0, duration: .55 }, .58)
    .fromTo(find('.name-line .period'), { clipPath: 'circle(0%)' }, {
      clipPath: 'circle(50%)', duration: .25, clearProps: 'clipPath',
    }, 'nameComplete');
}

function reveal(element: HTMLElement) {
  const animation = gsap.timeline({
    paused: true,
    defaults: { duration: .64, ease: 'power3.out', clearProps: 'opacity,transform' },
  });
  const find = (selector: string) => element.querySelectorAll<HTMLElement>(selector);

  if (element.matches('.tech-row')) {
    animation
      .from(find('dt'), { y: 12, opacity: 0 }, 0)
      .from(find('.tool-name'), { yPercent: 128, stagger: .055 }, 0);
    const separators = find('.stack-dot');
    if (separators.length) animation.from(separators, { scale: 0, stagger: .055 }, .1);
  } else if (element.matches('.stack-intro')) {
    animation
      .from(find('.eyebrow, h2, p'), { y: 24, opacity: 0, stagger: .07 }, 0)
      .from(find('.stack-dot'), { scale: 0 }, .22);
  } else {
    animation.from(find(':scope > div:first-child > *, :scope > dl > div'),
      { opacity: 0, y: 25, stagger: .055 }, 0);
  }
  return animation;
}

export function wipeProgress(distance: number, range: number) {
  const progress = gsap.utils.clamp(0, 1, distance / Math.max(1, range));
  return {
    scale: Math.min(1, 2 * progress),
    wave: Math.max(0, 2 * progress - 1),
    covered: progress >= .5,
  };
}

export function watchHero(root: HTMLElement, entrance?: gsap.core.Timeline) {
  const landing = root.querySelector<HTMLElement>('#top')!;
  const intro = landing.querySelector<HTMLElement>('.intro')!;
  const dot = intro.querySelector<HTMLElement>('.name-line .period')!;
  const wipe = root.querySelector<HTMLElement>('.project-wipe')!;
  const circle = wipe.querySelector('span')!;
  const wave = wipe.querySelector('svg')!;
  const projects = root.querySelector<HTMLElement>('#projects')!;
  let range = 1;
  let overflow = 0;
  let beyondCover = false;
  let wasCovered = false;
  let navigating = false;
  let autoplay: gsap.core.Tween | undefined;
  const cancelWave = () => {
    autoplay?.kill();
    autoplay = undefined;
  };
  const playWave = (lift: number) => {
    const progress = { lift };
    autoplay = gsap.to(progress, {
      lift: 1, duration: .78 * (1 - lift), ease: 'power2.inOut',
      onUpdate: () => {
        const top = range - (1 - progress.lift) * (range - overflow) / 2;
        window.scrollTo({ top, behavior: 'instant' });
      },
      onComplete: () => { autoplay = undefined; },
    });
  };
  const paint = (event?: Event) => {
    const distance = scrollPixel(window.scrollY);
    const pastIndex = distance > range + 1;
    if (beyondCover && pastIndex) return;
    beyondCover = pastIndex;
    if (distance > 0 && entrance) {
      entrance.progress(1);
      entrance = undefined;
    }
    const { scale, wave: lift, covered } = wipeProgress(distance - overflow, range - overflow);
    if (!covered || lift === 1) cancelWave();
    else if (!wasCovered && !navigating && event?.type === 'scroll') playWave(lift);
    wasCovered = covered;
    const rect = scale && !covered ? dot.getBoundingClientRect() : null;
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
    if (!rect) {
      intro.style.removeProperty('--push');
      return;
    }

    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const side = Math.max(innerWidth, innerHeight);
    const diameter = 2 * Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 2;
    const growth = (diameter - rect.width) * scale;
    intro.style.setProperty('--push', growth / 2 + 'px');
    const ratio = (rect.width + growth) / side;
    circle.style.transform = `translate3d(${x - side / 2}px,${y - side / 2}px,0) scale(${ratio})`;
  };
  const measure = () => {
    const top = projects.getBoundingClientRect().top + window.scrollY;
    range = scrollPixel(top);
    overflow = Math.max(0, intro.offsetHeight - innerHeight);
    intro.style.top = -overflow + 'px';
    projects.style.setProperty('--wave-offset', (top - range) + 'px');
    projects.style.setProperty('--wave-travel', Math.ceil((range - overflow) / 2) + 'px');
    beyondCover = false;
    paint();
  };
  landing.classList.add('pinned');
  const observer = new ResizeObserver(measure);
  observer.observe(intro);
  measure();
  const stopWheel = watchWheel(root, {
    threshold: () => Math.ceil((range + overflow) / 2),
    playing: () => !!autoplay,
    cancel: cancelWave,
  });
  const onAnchor = () => {
    cancelWave();
    navigating = true;
  };
  const resume = () => { navigating = false; };
  const listeners = new AbortController();
  const { signal } = listeners;
  root.addEventListener('click', event => {
    if (!event.defaultPrevented && event.target instanceof Element &&
        event.target.closest('a[href*="#"]')) onAnchor();
  }, { signal });
  window.addEventListener('hashchange', onAnchor, { signal });
  document.addEventListener('scrollend', resume, { signal });
  window.addEventListener('wheel', resume, { passive: true, signal });
  window.addEventListener('touchstart', resume, { passive: true, signal });
  window.addEventListener('keydown', resume, { signal });
  window.addEventListener('resize', measure, { signal });
  window.addEventListener('scroll', paint, { passive: true, signal });
  return () => {
    cancelWave();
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
  const observer = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      effects.get(target)?.play();
    }
  }, { rootMargin: '0px 0px -28px' });

  root.querySelectorAll<HTMLElement>(selectors).forEach(group => {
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
