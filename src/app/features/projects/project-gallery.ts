import { NgOptimizedImage } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { stepProject } from '../../layout/section-scroll';
import { AsciiMark } from './ascii-mark';
import { projects } from './projects';

@Component({
  selector: '[appProjects]',
  imports: [AsciiMark, NgOptimizedImage],
  templateUrl: './project-gallery.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProjectGallery {
  readonly en = input.required<boolean>();
  readonly page = input.required<string>();
  readonly active = input.required<string>();
  protected readonly projects = projects;
  protected readonly stepProject = stepProject;
}
