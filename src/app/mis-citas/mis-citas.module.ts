import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatSelectModule } from '@angular/material/select';

import { IonicModule } from '@ionic/angular/lazy';

import { MisCitasPageRoutingModule } from './mis-citas-routing.module';

import { MisCitasPage } from './mis-citas.page';
import { ComponentsModule } from '../components/components.module';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    MatSelectModule,
    IonicModule,
    MisCitasPageRoutingModule,
    ComponentsModule
  ],
  declarations: [MisCitasPage]
})
export class MisCitasPageModule {}
