import { TestBed } from '@angular/core/testing';
import { App } from './app';

describe('App', () => {
  it('renders the landing page without navigation or links to removed sections', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const page: HTMLElement = fixture.nativeElement;

    expect(page.querySelector('main h1')?.textContent).toContain('Rafidinjanahary');
    expect(page.querySelector('nav, [role="dialog"], a[href^="#"]')).toBeNull();
  });
});
