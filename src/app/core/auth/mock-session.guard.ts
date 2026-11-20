import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { MockSessionService } from './mock-session.service';

export const mockSessionGuard: CanActivateFn = () => {
  const session = inject(MockSessionService);
  const router = inject(Router);

  return session.isSignedIn() ? true : router.createUrlTree(['/login']);
};
