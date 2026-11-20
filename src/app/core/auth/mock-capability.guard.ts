import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { MockSessionService } from './mock-session.service';

export const mockCapabilityGuard: CanActivateFn = (route) => {
  const session = inject(MockSessionService);
  const router = inject(Router);
  const requiredCapability = route.data['requiredCapability'];
  const role = session.currentRole();
  const permissions: readonly string[] = role?.permissionKeys ?? [];

  if (typeof requiredCapability === 'string' && permissions.includes(requiredCapability)) {
    return true;
  }

  return router.createUrlTree(['/access-denied']);
};
