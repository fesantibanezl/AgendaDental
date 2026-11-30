import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';

import { UsuariosApiPage } from './usuarios-api.page';

const routes: Routes = [
  {
    path: '',
    component: UsuariosApiPage
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class UsuariosApiPageRoutingModule {}
