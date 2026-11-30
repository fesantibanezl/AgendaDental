import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';

import { HomePage } from './home.page';
import { MisDatosComponent } from '../components/mis-datos/mis-datos.component';
import { requiereSesion } from '../acceso/requiere-sesion';

const routes: Routes = [
  {
    path: '',
    component: HomePage,
    canActivateChild: [requiereSesion],
    children: [
      { path: '', redirectTo: 'mis-datos', pathMatch: 'full' },
      { path: 'mis-datos', component: MisDatosComponent },
      { path: 'experiencia-laboral', redirectTo: '/profesionales', pathMatch: 'full' },
      { path: 'certificaciones', redirectTo: '/profesionales', pathMatch: 'full' },
    ],
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class HomePageRoutingModule {}
