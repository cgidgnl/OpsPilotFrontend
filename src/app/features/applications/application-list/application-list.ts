import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { PlatformApi } from '../../../data-access/platform-api';
import { ApplicationHealth } from '../../../data-access/contracts/application';
import { PageStateComponent } from '../../../shared/page-state/page-state';

@Component({
  selector: 'app-application-list',
  imports: [DatePipe, PageStateComponent, RouterLink],
  templateUrl: './application-list.html',
  styleUrl: './application-list.css',
})
export class ApplicationListPage {
  private readonly api = inject(PlatformApi);
  protected readonly applications = this.api.applications();
  protected readonly environments = this.api.environments();
  protected readonly search = signal('');
  protected readonly healthFilter = signal<'ALL' | ApplicationHealth>('ALL');
  protected readonly environmentFilter = signal('ALL');
  protected readonly filteredApplications = computed(() => {
    if (!this.applications.hasValue()) {
      return [];
    }

    const query = this.search().trim().toLowerCase();
    const health = this.healthFilter();
    const environment = this.environmentFilter();

    return this.applications.value().items.filter((application) => {
      const matchesQuery = `${application.name} ${application.applicationId} ${application.ownerTeam}`
        .toLowerCase()
        .includes(query);
      return (
        matchesQuery &&
        (health === 'ALL' || application.healthStatus === health) &&
        (environment === 'ALL' || application.environmentIds.includes(environment))
      );
    });
  });

  protected updateSearch(event: Event): void {
    this.search.set((event.target as HTMLInputElement).value);
  }

  protected updateHealth(event: Event): void {
    this.healthFilter.set((event.target as HTMLSelectElement).value as 'ALL' | ApplicationHealth);
  }

  protected updateEnvironment(event: Event): void {
    this.environmentFilter.set((event.target as HTMLSelectElement).value);
  }
}
