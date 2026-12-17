import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'a[appCv]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'secondary',
    href: 'https://www.moucchi.me/CV-Emmanuel-Rafidinjanahary.pdf',
    download: 'CV-Emmanuel-Rafidinjanahary.pdf',
    type: 'application/pdf',
    hreflang: 'fr',
    '[attr.aria-label]': "en() ? 'Download my CV in French (PDF)' : 'Télécharger mon CV (PDF)'",
  },
  template: `
    <svg class="icon" aria-hidden="true"><use href="icons.svg#download" /></svg>
    {{ en() ? 'CV (FR)' : 'Mon CV' }}
  `,
})
export class CvLink {
  readonly en = input.required<boolean>();
}
