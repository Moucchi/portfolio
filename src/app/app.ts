import { Component } from '@angular/core';
import { Home } from './features/home/home';

@Component({
  selector: 'app-root',
  imports: [Home],
  templateUrl: './app.html',
  host: { class: 'block' },
})
export class App {}
