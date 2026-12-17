import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { javaLogo } from './java-logo';
import { RotateLogos } from './rotate-logos';

@Component({
  selector: 'tech-stack',
  imports: [RotateLogos],
  templateUrl: './tech-stack.html',
  styleUrl: './tech-stack.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TechStack {
  readonly en = input(false);
  protected readonly groups = [
    { fr: 'Langages', en: 'Languages', tools: ['Java', 'TypeScript', 'C++'] },
    { fr: 'Front-end', en: 'Frontend', tools: ['Angular', 'RxJS', 'Tailwind CSS', 'GSAP'] },
    { fr: 'Back-end', en: 'Backend', tools: ['Spring Boot', 'Spring MVC'] },
    { fr: 'Données', en: 'Data', tools: ['PostgreSQL'] },
    { fr: 'Objets connectés', en: 'IoT', tools: ['ESP32', 'MQTT', 'KiCad'] },
    { fr: 'Outils et tests', en: 'Tools & testing', tools: ['Git', 'Docker', 'JUnit'] },
  ] as const;
  protected readonly frame = signal<string>(javaLogo);
  protected readonly tools = this.groups.flatMap((group) => [...group.tools]);
  protected readonly active = signal(0);
}
