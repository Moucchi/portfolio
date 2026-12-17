import { vi } from 'vitest';
import { TestBed, DeferBlockState } from '@angular/core/testing';
import { mockViewport } from '../../testing/viewport';
import { TechStack } from './tech-stack';

beforeEach(mockViewport);
afterEach(() => vi.unstubAllGlobals());

it('rotates the ASCII technology logos every second and stops offscreen', async () => {
  vi.useFakeTimers();
  let visibility: (entries: { isIntersecting: boolean }[]) => void = () => {};
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: typeof visibility, options?: IntersectionObserverInit) {
        if (!options?.rootMargin) visibility = callback;
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener() {},
    removeEventListener() {},
  }));
  await TestBed.configureTestingModule({ imports: [TechStack] }).compileComponents();
  const fixture = TestBed.createComponent(TechStack);
  try {
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    const caption = () => root.querySelector('figcaption')?.textContent;
    const logo = () => root.querySelector('pre')?.textContent;
    const java = logo();
    expect(java?.split('\n')).toHaveLength(28);
    const [rotation] = await fixture.getDeferBlocks();
    await rotation.render(DeferBlockState.Complete);
    expect(logo()).toBe(java);
    visibility([{ isIntersecting: true }]);
    vi.advanceTimersByTime(850);
    fixture.detectChanges();
    const middle = logo();
    expect(middle).not.toBe(java);
    expect(middle?.split('\n')).toHaveLength(28);
    vi.advanceTimersByTime(149);
    fixture.detectChanges();
    expect(caption()).toBe('Java');
    vi.advanceTimersByTime(1);
    fixture.detectChanges();
    expect(caption()).toBe('TypeScript');
    expect(logo()).not.toBe(java);
    expect(logo()).not.toBe(middle);
    visibility([{ isIntersecting: false }]);
    vi.advanceTimersByTime(1000);
    fixture.detectChanges();
    expect(caption()).toBe('TypeScript');
    visibility([{ isIntersecting: true }]);
    const tools = Array.from(root.querySelectorAll('.tool-name'), (el) => el.textContent);
    for (const tool of tools.slice(2)) {
      vi.advanceTimersByTime(1000);
      fixture.detectChanges();
      expect(caption()).toBe(tool);
    }
    vi.advanceTimersByTime(1000);
    fixture.detectChanges();
    expect(caption()).toBe('Java');
    expect(logo()).toBe(java);
  } finally {
    fixture.destroy();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});

it('resumes the ASCII rotation when Angular replaces the visible figure', async () => {
  vi.useFakeTimers();
  const observers = new Map<Element, (visible: boolean) => void>();
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(private notify: (entries: { isIntersecting: boolean }[]) => void) {}
      observe(element: Element) {
        observers.set(element, (visible) => this.notify([{ isIntersecting: visible }]));
      }
      disconnect() {
        observers.clear();
      }
    },
  );
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener() {},
    removeEventListener() {},
  }));
  TestBed.overrideComponent(TechStack, {
    set: {
      template: `
      @if (en()) {
        <figure #art></figure>
        <ng-container [rotateLogos]="art" [tools]="tools" [(frame)]="frame" [(active)]="active" />
      } @else {
        <figure #art></figure>
        <ng-container [rotateLogos]="art" [tools]="tools" [(frame)]="frame" [(active)]="active" />
      }
      <figcaption>{{ tools[active()] }}</figcaption>
    `,
    },
  });
  await TestBed.configureTestingModule({ imports: [TechStack] }).compileComponents();
  const fixture = TestBed.createComponent(TechStack);
  try {
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    const original = root.querySelector('figure')!;
    observers.get(original)!(true);
    vi.advanceTimersByTime(800);
    fixture.componentRef.setInput('en', true);
    fixture.detectChanges();
    const replacement = root.querySelector('figure')!;
    expect(replacement).not.toBe(original);
    expect(observers.has(original)).toBe(false);
    observers.get(replacement)!(true);
    vi.advanceTimersByTime(1000);
    fixture.detectChanges();
    expect(root.querySelector('figcaption')?.textContent).toBe('TypeScript');
  } finally {
    fixture.destroy();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});
