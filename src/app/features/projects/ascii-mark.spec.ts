import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { gsap } from 'gsap';
import { vi } from 'vitest';
import { watchPageSwipes } from '../../layout/project-swipes';
import { AsciiMark } from './ascii-mark';

@Component({
  imports: [AsciiMark],
  template: `
    <section class="story">
      <div asciiMark>
        <picture><img alt="" /></picture><canvas></canvas>
      </div>
    </section>
    <section class="story"></section>
  `,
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
  vi.spyOn(image, 'naturalHeight', 'get').mockReturnValue(180);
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

function hoverFixture(reduced = false) {
  const logo = setup(reduced);
  logo.load();
  const bounds = new DOMRect(20, 100, 438, 438);
  vi.spyOn(logo.host, 'getBoundingClientRect').mockReturnValue(bounds);
  const drawImage = vi.fn();
  const getContext = vi.spyOn(HTMLCanvasElement.prototype, 'getContext');
  vi.mocked(getContext, { partial: true }).mockReturnValue({ drawImage, clearRect: vi.fn() });
  const add = vi.spyOn(gsap.ticker, 'add').mockImplementation((callback) => callback);
  const remove = vi.spyOn(gsap.ticker, 'remove').mockImplementation(() => {});
  let seconds = 0;
  return {
    ...logo,
    add,
    remove,
    getContext,
    move(clientX: number, clientY: number, pointerType = 'mouse') {
      const event = new MouseEvent('pointermove', { clientX, clientY });
      logo.host.dispatchEvent(Object.assign(event, { pointerType }));
    },
    touch(type: string, ...points: [number, number][]) {
      const touches = points.map(([clientX, clientY]) => ({ clientX, clientY }));
      const event = new Event(type, { bubbles: true, cancelable: true });
      return logo.host.closest('section')!.dispatchEvent(Object.assign(event, { touches }));
    },
    frame(delta: number) {
      drawImage.mockClear();
      seconds += delta / 1000;
      add.mock.calls.at(-1)![0](seconds, delta, 1, 0);
      return drawImage.mock.calls;
    },
  };
}

it('moves individual cells near the pointer in both axes, including on a wide logo', () => {
  const logo = hoverFixture();
  logo.move(130, 300);
  const [[, left, top], ...cells] = logo.frame(400);
  expect(cells.length).toBeGreaterThan(0);
  expect(cells.every(([, x, , w, h]) => x < 400 && w === 6 && h === 10)).toBe(true);
  expect(cells.some(([, x, y, , , dx, dy]) => dx !== x + left && dy !== y + top)).toBe(true);
  expect(logo.remove).not.toHaveBeenCalled();
  logo.move(350, 340);
  const moved = logo.frame(400).slice(1);
  expect(moved.length).toBeGreaterThan(0);
  expect(moved.every(([, x]) => x > 490)).toBe(true);
  logo.move(350, 110);
  expect(logo.frame(700)).toHaveLength(0);
  expect(logo.remove).toHaveBeenCalledOnce();
  expect(logo.host.classList.contains('scattering')).toBe(false);
});

it('keeps nearby characters moving independently under a still pointer', () => {
  const logo = hoverFixture();
  logo.move(239, 319);
  const cells = (delta: number) => logo.frame(delta).slice(1);
  const first = cells(600);
  expect(cells(16)).toHaveLength(0);
  const next = cells(400);
  expect(next.length).toBe(first.length);
  const shifts = next.map(([, , , , , x, y], i) => [x - first[i][5], y - first[i][6]]);
  expect(shifts.some(([x, y]) => x > 0 && y < 0)).toBe(true);
  expect(shifts.some(([x, y]) => x < 0 && y > 0)).toBe(true);
  expect(shifts[0]).toEqual([0, 0]);
  expect(logo.add).toHaveBeenCalledOnce();
  expect(logo.remove).not.toHaveBeenCalled();
  document.dispatchEvent(new Event('visibilitychange'));
  expect(logo.remove).toHaveBeenCalledOnce();
});

it('coalesces pointer events and returns smoothly to the original on exit', () => {
  const logo = hoverFixture();
  logo.move(200, 320);
  logo.move(201, 320);
  expect(logo.add).toHaveBeenCalledOnce();
  logo.frame(400);
  logo.host.dispatchEvent(new Event('pointerleave'));
  logo.frame(16);
  expect(logo.host.classList.contains('scattering')).toBe(true);
  logo.frame(700);
  expect(logo.host.classList.contains('scattering')).toBe(false);
  expect(logo.host.querySelector('canvas')!.width).toBe(0);
});

it('releases the canvas and ticker on motion changes or destruction', () => {
  const logo = hoverFixture();
  logo.move(200, 320);
  logo.frame(16);
  logo.motion.matches = true;
  logo.motion.dispatchEvent(new Event('change'));
  expect(logo.remove).toHaveBeenCalledOnce();
  expect(logo.host.classList.contains('scattering')).toBe(false);
  logo.motion.matches = false;
  logo.move(200, 320);
  logo.fixture.destroy();
  expect(logo.remove).toHaveBeenCalledTimes(2);
  logo.move(250, 300);
  expect(logo.add).toHaveBeenCalledTimes(2);
});

it('tracks a finger entering from the text and releases on cancellation or multitouch', () => {
  const logo = hoverFixture();
  logo.touch('touchstart', [70, 55]);
  expect(logo.add).not.toHaveBeenCalled();
  expect(logo.touch('touchmove', [130, 305])).toBe(true);
  const first = logo.frame(16).slice(1);
  expect(first.length).toBeGreaterThan(0);
  expect(logo.touch('touchmove', [350, 335])).toBe(true);
  const next = logo.frame(300).slice(1);
  expect(next.length).toBeGreaterThan(0);
  expect(next[0][1]).toBeGreaterThan(first[0][1]);
  logo.touch('touchcancel');
  logo.frame(700);
  expect(logo.remove).toHaveBeenCalledOnce();
  logo.touch('touchstart', [200, 310]);
  logo.frame(16);
  logo.touch('touchmove', [200, 310], [205, 310]);
  logo.frame(700);
  expect(logo.remove).toHaveBeenCalledTimes(2);
});

it('leaves horizontal scrolling native and lets a vertical swipe open the next project', () => {
  const logo = hoverFixture();
  const track: HTMLElement = logo.fixture.nativeElement;
  Object.defineProperty(track, 'clientWidth', { value: 390 });
  track.scrollTo = vi.fn();
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  const stop = watchPageSwipes(track, track, track, () => undefined);
  try {
    expect(logo.touch('touchstart', [290, 320])).toBe(true);
    expect(logo.touch('touchmove', [150, 315])).toBe(true);
    expect(logo.frame(16).length).toBeGreaterThan(1);
    logo.touch('touchend');
    logo.frame(700);
    expect(track.scrollTo).not.toHaveBeenCalled();
    expect(logo.touch('touchstart', [190, 355])).toBe(true);
    expect(logo.touch('touchmove', [194, 280])).toBe(false);
    expect(logo.frame(16).length).toBeGreaterThan(1);
    logo.touch('touchend');
    expect(track.scrollTo).toHaveBeenCalledWith({ left: 390 });
    logo.frame(700);
    expect(logo.host.classList.contains('scattering')).toBe(false);
  } finally {
    stop();
  }
});

it('ignores duplicate touch pointer events and respects reduced motion', () => {
  const logo = hoverFixture();
  logo.move(220, 110);
  logo.move(220, 310, 'touch');
  logo.motion.matches = true;
  logo.move(220, 310);
  logo.touch('touchstart', [220, 310]);
  expect(logo.getContext).not.toHaveBeenCalled();
  expect(logo.add).not.toHaveBeenCalled();
});
