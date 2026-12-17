import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  signal,
} from '@angular/core';
import { CvLink } from '../../shared/cv-link';
import { contactEmail } from '../../shared/social-links';

type CopyStatus = 'idle' | 'pending' | 'success' | 'failure';

@Component({
  selector: '[appContact]',
  imports: [CvLink],
  templateUrl: './contact.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Contact {
  readonly en = input.required<boolean>();
  protected readonly email = contactEmail;
  protected readonly status = signal<CopyStatus>('idle');
  private readonly destroy = inject(DestroyRef);
  private resetMessage?: number;

  constructor() {
    this.destroy.onDestroy(() => clearTimeout(this.resetMessage));
  }

  protected async copyEmail(): Promise<void> {
    window.clearTimeout(this.resetMessage);
    this.status.set('pending');
    let result: CopyStatus;
    try {
      await navigator.clipboard.writeText(this.email);
      result = 'success';
    } catch {
      result = 'failure';
    }
    if (this.destroy.destroyed) return;
    this.status.set(result);
    this.resetMessage = window.setTimeout(() => this.status.set('idle'), 3500);
  }
}
