import { Measurement } from './measurement';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { type Choices, consentKey, readChoice, refused, remember } from './consent';

@Component({
  selector: 'privacy-choices',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './privacy.html',
  styleUrl: './privacy.css',
  host: { 'data-clarity-mask': 'true' },
})
export class Privacy {
  readonly en = input.required<boolean>();
  readonly email = input.required<string>();
  protected readonly pending = signal(false);
  protected readonly draft = signal<Choices>(refused);
  protected readonly storageError = signal(false);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('preferences');
  private readonly measurement = inject(Measurement);
  private choice: Choices = refused;
  private timer?: number;

  constructor() {
    const destroy = inject(DestroyRef);
    afterNextRender(() => {
      this.restore();
      const sync = (event: StorageEvent) => {
        if (event.key === consentKey || event.key === null) this.restore();
      };
      const resume = (event: PageTransitionEvent) => {
        if (event.persisted) this.restore();
      };
      window.addEventListener('storage', sync);
      window.addEventListener('pageshow', resume);
      destroy.onDestroy(() => {
        clearTimeout(this.timer);
        window.removeEventListener('storage', sync);
        window.removeEventListener('pageshow', resume);
      });
    });
  }

  protected open() {
    this.draft.set(this.choice);
    this.dialog().nativeElement.showModal();
  }

  protected change(key: keyof Choices, checked: boolean) {
    this.draft.update((value) => ({ ...value, [key]: checked }));
  }

  protected all(value: boolean) {
    this.save({ analytics: value, clarity: value });
  }

  protected save(choice: Choices) {
    const record = remember(choice);
    this.storageError.set(!record);
    if (this.dialog().nativeElement.open) this.dialog().nativeElement.close();
    this.apply(record);
    this.pending.set(false);
  }

  private restore() {
    let record = null;
    try {
      record = readChoice(localStorage);
    } catch {
      record = null;
    }
    this.apply(record);
  }

  private apply(record: ReturnType<typeof readChoice>) {
    clearTimeout(this.timer);
    this.pending.set(!record);
    this.choice = record ?? refused;
    this.draft.set(this.choice);
    this.measurement.apply(this.choice);
    if (record) {
      this.timer = window.setTimeout(
        () => this.restore(),
        Math.min(record.expires - Date.now(), 2 ** 31 - 1),
      );
    }
  }
}
