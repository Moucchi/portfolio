import { DeferBlockBehavior, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

class ViewportStub {
  observe(_: Element) {}
  unobserve(_: Element) {}
  disconnect() {}
}
export function mockViewport(): void {
  vi.stubGlobal('IntersectionObserver', ViewportStub);
  TestBed.configureTestingModule({ deferBlockBehavior: DeferBlockBehavior.Manual });
}
