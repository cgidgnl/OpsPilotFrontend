import { DatePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { PlatformApi } from '../../../data-access/platform-api';
import { PageStateComponent } from '../../../shared/page-state/page-state';

@Component({
  selector: 'app-application-detail',
  imports: [DatePipe, PageStateComponent, RouterLink],
  templateUrl: './application-detail.html',
  styleUrl: './application-detail.css',
})
export class ApplicationDetailPage {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(PlatformApi);
  private readonly routeParams = toSignal(this.route.paramMap, {
    initialValue: this.route.snapshot.paramMap,
  });
  protected readonly applicationId = computed(() => this.routeParams().get('applicationId') ?? '');
  protected readonly application = this.api.application(() => this.applicationId());
}
