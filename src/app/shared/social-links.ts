import { ChangeDetectionStrategy, Component } from '@angular/core';

export const contactEmail = 'emmanuel.rafidinjanahary@etu.univ-cotedazur.fr';
export const socialLinks = [
  { name: 'GitHub', url: 'https://github.com/Moucchi', icon: 'github' },
  { name: 'LinkedIn', url: 'https://www.linkedin.com/in/moucchi/', icon: 'linkedin' },
] as const;

@Component({
  selector: '[appSocialLinks]',
  template: `@for (link of links; track link.url) {
    <a [href]="link.url" rel="me"
      ><svg class="icon" aria-hidden="true"><use [attr.href]="'icons.svg#' + link.icon" /></svg
      >{{ link.name }}</a
    >
  }`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SocialLinks {
  protected readonly links = socialLinks;
}
