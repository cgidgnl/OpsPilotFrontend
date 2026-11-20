import { Component, input, output } from '@angular/core';

export type PageStateKind = 'planned' | 'loading' | 'empty' | 'partial' | 'stale' | 'error' | 'forbidden';

@Component({
  selector: 'app-page-state',
  templateUrl: './page-state.html',
})
export class PageStateComponent {
  readonly state = input.required<PageStateKind>();
  readonly title = input.required<string>();
  readonly description = input.required<string>();
  readonly actionLabel = input<string | null>(null);
  readonly action = output<void>();

  protected requestAction(): void {
    this.action.emit();
  }
}
