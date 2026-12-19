import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { AsciiMark } from './ascii-mark';

@Component({
  imports: [AsciiMark],
  template: '<div asciiMark><picture><img alt=""></picture><canvas></canvas></div>',
})
class Logo {}

function setup(reduced = false) {
  const motion = Object.assign(new EventTarget(), { matches: reduced });
  vi.stubGlobal('matchMedia', () => motion);
  const disconnect = vi.fn();
  type Notify = (entries: { isIntersecting: boolean; intersectionRatio: number }[]) => void;
  let notify: Notify = () => {};
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: Notify) {
        notify = callback;
      }
      observe() {}
      disconnect = disconnect;
    },
  );
  const fixture = TestBed.createComponent(Logo);
  fixture.detectChanges();
  const root: HTMLElement = fixture.nativeElement;
  const host = root.querySelector('div')!;
  const image = host.querySelector('img')!;
  const ready = vi.spyOn(image, 'complete', 'get').mockReturnValue(false);
  vi.spyOn(image, 'naturalWidth', 'get').mockReturnValue(876);
  return {
    fixture,
    host,
    motion,
    disconnect,
    show: (ratio: number) => notify([{ isIntersecting: ratio > 0, intersectionRatio: ratio }]),
    load() {
      ready.mockReturnValue(true);
      image.dispatchEvent(new Event('load'));
    },
    entry() {
      fixture.detectChanges();
      return host.getAttribute('data-entry');
    },
  };
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('fades in once, even if the image loads between visits to the slide', () => {
  const logo = setup();
  logo.show(1);
  expect(logo.entry()).toBe('waiting');
  logo.show(0);
  logo.load();
  logo.show(0.05);
  expect(logo.entry()).toBe('waiting');
  logo.show(0.8);
  expect(logo.entry()).toBe('entering');
  expect(logo.disconnect).toHaveBeenCalled();
  logo.host.dispatchEvent(
    Object.assign(new Event('animationend'), { animationName: 'project-enter' }),
  );
  logo.show(1);
  logo.load();
  expect(logo.entry()).toBeNull();
});

it('reveals a lazy logo on load and stops the effect if motion is reduced', () => {
  const logo = setup();
  logo.show(1);
  logo.load();
  expect(logo.entry()).toBe('entering');
  logo.motion.matches = true;
  logo.motion.dispatchEvent(new Event('change'));
  expect(logo.entry()).toBeNull();
});

it('keeps the static image visible with reduced motion', () => {
  const logo = setup(true);
  expect(logo.entry()).toBeNull();
});

it('disconnects before a pending image can start an animation after teardown', () => {
  const logo = setup();
  logo.show(1);
  logo.fixture.destroy();
  expect(logo.disconnect).toHaveBeenCalled();
  logo.load();
});
