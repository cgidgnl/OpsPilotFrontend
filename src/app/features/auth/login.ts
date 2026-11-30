import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MOCK_ROLE_PROFILES, MockRoleId } from '../../core/auth/mock-roles';
import { MockSessionService } from '../../core/auth/mock-session.service';
import { ThemeService } from '../../core/theme/theme.service';

@Component({
  imports: [RouterLink],
  selector: 'app-login-page',
  templateUrl: './login.html',
})
export class LoginPage {
  protected readonly roles = MOCK_ROLE_PROFILES;
  protected readonly selectedRole = signal<MockRoleId | null>(null);
  private readonly router = inject(Router);
  private readonly session = inject(MockSessionService);
  protected readonly theme = inject(ThemeService);

  protected continueAsSelectedRole(): void {
    const roleId = this.selectedRole();
    if (!roleId) {
      return;
    }

    this.session.signInAs(roleId);
    void this.router.navigateByUrl('/overview');
  }

  protected toggleTheme(): void {
    this.theme.toggle();
  }
}
