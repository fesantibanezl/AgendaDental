import { NgModule } from '@angular/core';
import { PreloadAllModules, RouterModule, Routes } from '@angular/router';
import { requiereSesion } from './acceso/requiere-sesion';
import { soloInvitados } from './acceso/solo-invitados';

// Login abre primero; las páginas del paciente se cargan por separado y requieren sesión.
const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  {
    path: 'login',
    canActivate: [soloInvitados],
    loadChildren: () => import('./login/login.module').then(m => m.LoginPageModule),
  },
  {
    path: 'registro',
    canActivate: [soloInvitados],
    loadChildren: () => import('./registro/registro.module').then(m => m.RegistroPageModule),
  },
  {
    path: 'home',
    canActivate: [requiereSesion],
    loadChildren: () => import('./home/home.module').then(m => m.HomePageModule),
  },
  {
    path: 'profesionales',
    canActivate: [requiereSesion],
    loadChildren: () => import('./profesionales/profesionales.module').then(m => m.ProfesionalesPageModule),
  },
  {
    path: 'mis-citas',
    canActivate: [requiereSesion],
    loadChildren: () => import('./mis-citas/mis-citas.module').then(m => m.MisCitasPageModule),
  },
  {
    path: 'reservar-cita',
    canActivate: [requiereSesion],
    loadChildren: () => import('./reservar-cita/reservar-cita.module').then(m => m.ReservarCitaPageModule),
  },
  {
    path: 'perfil',
    canActivate: [requiereSesion],
    loadChildren: () => import('./perfil/perfil.module').then(m => m.PerfilPageModule),
  },
  {
    path: 'usuarios-api',
    redirectTo: '/perfil',
    pathMatch: 'full',
  },
  {
    path: 'no-encontrada',
    loadChildren: () => import('./no-encontrada/no-encontrada.module').then(m => m.NoEncontradaPageModule),
  },
  {
    path: 'mapa',
    canActivate: [requiereSesion],
    loadChildren: () => import('./mapa/mapa.module').then(m => m.MapaPageModule),
  },
  { path: '**', redirectTo: 'no-encontrada' },
];

@NgModule({
  // Precarga los módulos de las demás páginas después de la navegación inicial.
  imports: [RouterModule.forRoot(routes, { preloadingStrategy: PreloadAllModules })],
  exports: [RouterModule],
})
export class AppRoutingModule {}
