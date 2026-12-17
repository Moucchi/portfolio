import { NgOptimizedImage } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: '[appValorant]',
  imports: [NgOptimizedImage],
  templateUrl: './valorant.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Valorant {
  readonly en = input.required<boolean>();
}
