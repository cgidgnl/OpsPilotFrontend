import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { PageStateComponent, PageStateKind } from '../page-state/page-state';

@Component({
  imports: [PageStateComponent],
  selector: 'app-feature-placeholder-page',
  templateUrl: './feature-placeholder.html',
})
export class FeaturePlaceholderPage {
  private readonly route = inject(ActivatedRoute);
  protected readonly title = String(this.route.snapshot.data['title'] ?? 'Workspace');
  protected readonly description = String(this.route.snapshot.data['description'] ?? 'This workspace area is not available yet.');
  protected readonly roadmapPhase = String(this.route.snapshot.data['roadmapPhase'] ?? 'Planned');
  protected readonly state: PageStateKind = this.route.snapshot.data['state'] === 'forbidden' ? 'forbidden' : 'planned';
}
