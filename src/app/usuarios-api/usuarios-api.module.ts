import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular/lazy';

import { UsuariosApiPageRoutingModule } from './usuarios-api-routing.module';

import { UsuariosApiPage } from './usuarios-api.page';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    UsuariosApiPageRoutingModule
  ],
  declarations: [UsuariosApiPage]
})
export class UsuariosApiPageModule {}
