import { DatePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MockSessionService } from '../../core/auth/mock-session.service';
import { PlatformApi } from '../../data-access/platform-api';
import { PageStateComponent } from '../../shared/page-state/page-state';

@Component({
  imports: [DatePipe, PageStateComponent, RouterLink],
  selector: 'app-mock-overview-page',
  templateUrl: './mock-overview.html',
})
export class MockOverviewPage {
  private readonly api = inject(PlatformApi);
  private readonly session = inject(MockSessionService);
  protected readonly role = computed(() => this.session.currentRole());
  protected readonly summary = this.api.dashboardSummary();
  protected readonly applications = this.api.applications();
  protected readonly incidents = this.api.incidents(5);
}
