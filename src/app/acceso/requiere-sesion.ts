import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SesionService } from './sesion.service';

// Si no hay una sesión activa, devuelve al usuario a Login.
export const requiereSesion: CanActivateFn = async () => {
  const sesion = inject(SesionService);
  const router = inject(Router);
  try { return await sesion.verificarSesion() ? true : router.createUrlTree(['/login']); }
  catch { return router.createUrlTree(['/login']); }
};
