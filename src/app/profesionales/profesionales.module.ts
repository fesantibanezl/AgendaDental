import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';

import { IonicModule } from '@ionic/angular/lazy';

import { ProfesionalesPageRoutingModule } from './profesionales-routing.module';

import { ProfesionalesPage } from './profesionales.page';
import { ComponentsModule } from '../components/components.module';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    MatSelectModule,
    MatButtonModule,
    IonicModule,
    ProfesionalesPageRoutingModule,
    ComponentsModule
  ],
  declarations: [ProfesionalesPage]
})
export class ProfesionalesPageModule {}
