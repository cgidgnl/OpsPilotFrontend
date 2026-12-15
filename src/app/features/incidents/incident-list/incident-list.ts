import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PlatformApi } from '../../../data-access/platform-api';
import { PageStateComponent } from '../../../shared/page-state/page-state';

@Component({
  selector: 'app-incident-list',
  imports: [DatePipe, RouterLink, PageStateComponent],
  templateUrl: './incident-list.html',
})
export class IncidentListPage {
  private readonly api = inject(PlatformApi);
  protected readonly applications = this.api.applications();
  protected readonly status = signal('');
  protected readonly application = signal('');
  protected readonly page = signal(0);
  protected readonly pageSize = 20;
  protected readonly incidents = this.api.incidentList(() => ({
    status: this.status(),
    application: this.application(),
    page: this.page(),
    size: this.pageSize,
  }));
  protected readonly totalPages = computed(() => Math.max(1, Math.ceil((this.incidents.value()?.total ?? 0) / this.pageSize)));

  protected setStatus(value: string): void {
    this.status.set(value);
    this.page.set(0);
  }

  protected setApplication(value: string): void {
    this.application.set(value);
    this.page.set(0);
  }

  protected previousPage(): void {
    this.page.update((current) => Math.max(0, current - 1));
  }

  protected nextPage(): void {
    this.page.update((current) => Math.min(this.totalPages() - 1, current + 1));
  }
}
