import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';

import { HomePage } from './home.page';

const routes: Routes = [
  { path: '', component: HomePage, pathMatch: 'full' },
  { path: 'mis-datos', redirectTo: '/perfil', pathMatch: 'full' },
  { path: 'experiencia-laboral', redirectTo: '/profesionales', pathMatch: 'full' },
  { path: 'certificaciones', redirectTo: '/profesionales', pathMatch: 'full' },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class HomePageRoutingModule {}
