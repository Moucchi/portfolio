import {ChangeDetectionStrategy, Component, computed, signal} from '@angular/core';
import {Home} from './features/home/home';
import {MatIcon} from '@angular/material/icon';
import {NavOverlay, NavLink} from './layout/nav-overlay/nav-overlay';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.css',
  imports: [Home, MatIcon, NavOverlay],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  protected readonly menuOpen = signal(false);
  protected readonly iconState = computed(() => this.menuOpen() ? 'close' : 'menu');

  protected readonly links: NavLink[] = [
    {label: 'Home', href: '#home'},
    {label: 'Projects', href: '#projects'},
    {label: 'Community', href: '#community'},
    {label: 'Certifications', href: '#certifications'},
    {label: 'Contact', href: '#contact'},
  ];

  protected toggleMenu(): void {
    this.menuOpen.update(v => !v);
  }
}
