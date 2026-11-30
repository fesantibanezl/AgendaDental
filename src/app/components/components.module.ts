import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular/lazy';
import { MAT_DATE_LOCALE, provideNativeDateAdapter } from '@angular/material/core';
import { MatDatepickerIntl, MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatChipsModule } from '@angular/material/chips';
import { MisDatosComponent } from './mis-datos/mis-datos.component';
import { FotoPerfilComponent } from './foto-perfil/foto-perfil.component';
import { ExperienciaLaboralComponent } from './experiencia-laboral/experiencia-laboral.component';
import { CertificacionesComponent } from './certificaciones/certificaciones.component';
import { TarjetaCitaComponent } from './tarjeta-cita/tarjeta-cita.component';
import { InsigniaEstadoComponent } from './insignia-estado/insignia-estado.component';
import { NombreValidatorDirective, RutValidatorDirective, TelefonoValidatorDirective } from './datos-personales-validators.directive';

@NgModule({
  imports: [CommonModule, FormsModule, ReactiveFormsModule, IonicModule,
    MatDatepickerModule, MatFormFieldModule, MatInputModule, MatChipsModule],
  providers: [
    provideNativeDateAdapter(),
    { provide: MAT_DATE_LOCALE, useValue: 'es-CL' },
    { provide: MatDatepickerIntl, useFactory: () => Object.assign(new MatDatepickerIntl(), {
      calendarLabel: 'Calendario', openCalendarLabel: 'Abrir calendario', closeCalendarLabel: 'Cerrar calendario',
      prevMonthLabel: 'Mes anterior', nextMonthLabel: 'Mes siguiente', prevYearLabel: 'Año anterior', nextYearLabel: 'Año siguiente',
      prevMultiYearLabel: 'Período anterior', nextMultiYearLabel: 'Período siguiente',
      switchToMonthViewLabel: 'Elegir día', switchToMultiYearViewLabel: 'Elegir año y mes',
    }) },
  ],
  declarations: [MisDatosComponent, FotoPerfilComponent, ExperienciaLaboralComponent, CertificacionesComponent, TarjetaCitaComponent, InsigniaEstadoComponent,
    NombreValidatorDirective, RutValidatorDirective, TelefonoValidatorDirective],
  exports: [MisDatosComponent, FotoPerfilComponent, ExperienciaLaboralComponent, CertificacionesComponent, TarjetaCitaComponent, InsigniaEstadoComponent,
    NombreValidatorDirective, RutValidatorDirective, TelefonoValidatorDirective, MatDatepickerModule, MatFormFieldModule, MatInputModule],
})
export class ComponentsModule {}
