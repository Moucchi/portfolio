import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Home } from './home';

describe('Home', () => {
  let component: Home;
  let fixture: ComponentFixture<Home>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Home]
    })
    .compileComponents();

    fixture = TestBed.createComponent(Home);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('positions the ASCII highlight under the pointer', () => {
    const portrait: HTMLElement = fixture.nativeElement.querySelector('figure');
    portrait.dispatchEvent(new MouseEvent('pointermove', { clientX: 42, clientY: 28 }));

    expect(portrait.style.getPropertyValue('--pointer-x')).toBe('42px');
    expect(portrait.style.getPropertyValue('--pointer-y')).toBe('28px');
  });
});
