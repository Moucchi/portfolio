import {ChangeDetectionStrategy, Component} from '@angular/core';
import {Home} from './features/home/home';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.css',
  imports: [
    Home
  ],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class App {
}
