import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MockSessionService } from '../../core/auth/mock-session.service';

@Component({
  imports: [RouterLink],
  selector: 'app-mock-overview-page',
  templateUrl: './mock-overview.html',
})
export class MockOverviewPage {
  private readonly session = inject(MockSessionService);
  private readonly router = inject(Router);
  protected readonly role = computed(() => this.session.currentRole());

  protected endSession(): void {
    this.session.signOut();
    void this.router.navigateByUrl('/login');
  }
}
