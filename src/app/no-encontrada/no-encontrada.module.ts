import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular/lazy';

import { NoEncontradaPageRoutingModule } from './no-encontrada-routing.module';

import { NoEncontradaPage } from './no-encontrada.page';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    NoEncontradaPageRoutingModule
  ],
  declarations: [NoEncontradaPage]
})
export class NoEncontradaPageModule {}
