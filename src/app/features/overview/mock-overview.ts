import { Component, computed, inject } from '@angular/core';
import { MockSessionService } from '../../core/auth/mock-session.service';
import { PageStateComponent, PageStateKind } from '../../shared/page-state/page-state';

@Component({
  imports: [PageStateComponent],
  selector: 'app-mock-overview-page',
  templateUrl: './mock-overview.html',
})
export class MockOverviewPage {
  private readonly session = inject(MockSessionService);
  protected readonly role = computed(() => this.session.currentRole());
  protected readonly plannedState: PageStateKind = 'planned';
}
