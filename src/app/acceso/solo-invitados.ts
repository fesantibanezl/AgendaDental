import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SesionService } from './sesion.service';

export const soloInvitados: CanActivateFn = async () => {
  const sesion = inject(SesionService);
  const router = inject(Router);
  try { return await sesion.verificarSesion() ? router.createUrlTree(['/home']) : true; }
  catch { return true; }
};
