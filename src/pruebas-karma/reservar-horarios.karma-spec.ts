import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ChangeDetectorRef } from '@angular/core';
import { RouterModule } from '@angular/router';
import { CatalogoService } from '../app/agenda/catalogo.service';
import { CitasService } from '../app/agenda/citas.service';
import { PRESTACIONES, PROFESIONALES } from '../app/agenda/catalogo';
import { ReservarCitaPageModule } from '../app/reservar-cita/reservar-cita.module';
import { ReservarCitaPage } from '../app/reservar-cita/reservar-cita.page';

type Disponibilidad = { horarios: string[]; repetida: boolean };
type Selector = HTMLElement & { value: string; disabled: boolean };

describe('Reserva de cita — regresión del selector de horas', () => {
  let fixture: ComponentFixture<ReservarCitaPage>;
  let disponibilidad: jasmine.Spy;
  let responder: (value: Disponibilidad) => void;

  beforeEach(async () => {
    disponibilidad = jasmine.createSpy('consultar disponibilidad').and.callFake(() =>
      new Promise<Disponibilidad>(resolve => { responder = resolve; }));
    await TestBed.configureTestingModule({
      imports: [ReservarCitaPageModule, RouterModule.forRoot([])],
      providers: [
        { provide: CatalogoService, useValue: { profesionales: () => PROFESIONALES, prestaciones: () => PRESTACIONES } },
        { provide: CitasService, useValue: { disponibilidad } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(ReservarCitaPage);
    fixture.componentInstance.hoy = new Date(2030, 0, 1);
    await fixture.whenStable();
  });

  async function seleccionar(nombre: string, valor: string): Promise<void> {
    const control = fixture.nativeElement.querySelector(`ion-select[name="${nombre}"]`) as Selector;
    control.value = valor;
    // Recorre el ControlValueAccessor real de Ionic; no invoca el método de la página.
    control.dispatchEvent(new CustomEvent('ionChange', { detail: { value: valor }, bubbles: true }));
    await fixture.whenStable();
  }

  async function elegirDiaEnCalendario(): Promise<void> {
    (fixture.nativeElement.querySelector('mat-datepicker-toggle button') as HTMLButtonElement).click();
    await fixture.whenStable();
    const dia = Array.from(document.querySelectorAll<HTMLButtonElement>('button.mat-calendar-body-cell'))
      .find(boton => boton.querySelector('.mat-calendar-body-cell-content')?.textContent?.trim() === '3');
    expect(dia).withContext('El calendario real debe mostrar el día 3 de enero de 2030').toBeDefined();
    dia!.click();
    await fixture.whenStable();
  }

  for (const profesional of PROFESIONALES) {
    it(`habilita las horas de ${profesional.nombre} después de elegir la fecha, sin pulsar Reservar`, async () => {
      const reservar = spyOn(fixture.componentInstance, 'reservar').and.callThrough();
      await seleccionar('prestacion', profesional.prestaciones[0]);
      await seleccionar('profesional', profesional.id);
      await elegirDiaEnCalendario();
      expect(disponibilidad).toHaveBeenCalledOnceWith(profesional.id, '2030-01-03');
      const hora = fixture.nativeElement.querySelector('ion-select[name="hora"]') as Selector;
      expect(hora.disabled).toBeTrue();
      expect(fixture.nativeElement.textContent).toContain('Consultando horarios disponibles');
      expect(fixture.nativeElement.textContent).not.toContain('No hay horas disponibles');

      // La respuesta llega después de cerrar el calendario y estabilizar la vista.
      // No se pulsa otro control ni se fuerza detectChanges() tras recibirla.
      responder({ horarios: ['09:00', '09:30', '10:00'], repetida: false });
      await Promise.resolve();
      await fixture.whenStable();
      expect(hora.disabled).withContext('Las horas deben habilitarse sin pulsar Reservar').toBeFalse();
      expect(Array.from(hora.querySelectorAll('ion-select-option')).map(opcion => opcion.textContent?.trim()))
        .toEqual(['09:00', '09:30', '10:00']);
      expect(fixture.nativeElement.textContent).not.toContain('Consultando horarios disponibles');
      expect(fixture.nativeElement.textContent).not.toContain('No hay horas disponibles');
      expect(reservar).not.toHaveBeenCalled();
    });
  }

  it('actualiza las horas aunque Ionic haya suspendido la detección de la vista durante la consulta', async () => {
    const reservar = spyOn(fixture.componentInstance, 'reservar').and.callThrough();
    await seleccionar('prestacion', 'restauracion');
    await seleccionar('profesional', 'nicolas');
    await elegirDiaEnCalendario();
    const hora = fixture.nativeElement.querySelector('ion-select[name="hora"]') as Selector;
    expect(hora.disabled).toBeTrue();

    // Ionic suspende vistas durante las transiciones. La respuesta puede llegar
    // antes de que la vista vuelva a participar en la detección automática.
    const vista = fixture.debugElement.injector.get(ChangeDetectorRef);
    vista.detach();
    try {
      responder({ horarios: ['09:00', '09:30'], repetida: false });
      await Promise.resolve();
      await fixture.whenStable();
      expect(hora.disabled).withContext('La respuesta debe actualizar el selector sin un clic que reactive la vista').toBeFalse();
      expect(fixture.nativeElement.textContent).not.toContain('Consultando horarios disponibles');
      expect(reservar).not.toHaveBeenCalled();
    } finally {
      vista.reattach();
    }
  });
});
