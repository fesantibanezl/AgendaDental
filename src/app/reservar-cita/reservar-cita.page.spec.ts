import { TestBed } from '@angular/core/testing';
import { CatalogoService } from '../agenda/catalogo.service';
import { CitasService } from '../agenda/citas.service';
import { RouterModule } from '@angular/router';
import { ReservarCitaPageModule } from './reservar-cita.module';
import { ReservarCitaPage } from './reservar-cita.page';
import { PRESTACIONES, PROFESIONALES } from '../agenda/catalogo';
import { vi } from 'vitest';
import { By } from '@angular/platform-browser';

describe('ReservarCitaPage', () => {
  let disponibilidad: ReturnType<typeof vi.fn>;
  async function consultaPendiente(profesional = PROFESIONALES[0]) {
    let responder!: (value: { horarios: string[]; repetida: boolean }) => void;
    let rechazar!: (error: Error) => void;
    disponibilidad.mockReturnValueOnce(new Promise((resolve, reject) => { responder = resolve; rechazar = reject; }));
    const fixture = TestBed.createComponent(ReservarCitaPage);
    await fixture.whenStable();
    fixture.debugElement.query(By.css('ion-select[name="prestacion"]')).triggerEventHandler('ngModelChange', profesional.prestaciones[0]);
    fixture.debugElement.query(By.css('ion-select[name="profesional"]')).triggerEventHandler('ngModelChange', profesional.id);
    fixture.debugElement.query(By.css('input[name="fecha"]')).triggerEventHandler('dateChange', { value: new Date(2030, 0, 3) });
    await fixture.whenStable();
    const select = fixture.nativeElement.querySelector('ion-select[name="hora"]') as HTMLElement & { disabled: boolean };
    return { fixture, responder, rechazar, select };
  }
  beforeEach(async () => {
    disponibilidad = vi.fn();
    await TestBed.configureTestingModule({
      imports: [ReservarCitaPageModule, RouterModule.forRoot([])],
      providers: [
        {provide: CatalogoService, useValue: {profesionales: () => PROFESIONALES, prestaciones: () => PRESTACIONES}},
        {provide: CitasService, useValue: { disponibilidad }},
      ],
    }).compileComponents();
  });

  it('should create', () => {
    const fixture = TestBed.createComponent(ReservarCitaPage);
    fixture.detectChanges();
    expect(fixture.componentInstance).toBeTruthy();
  });

  it.each(PROFESIONALES)('habilita las horas de $id al recibir la consulta, sin pulsar Reservar', async profesional => {
    const { fixture, responder, select } = await consultaPendiente(profesional);
    expect(select.disabled).toBe(true);

    // La respuesta llega cuando el calendario y los ngModel ya están estables.
    // No hay clic adicional ni detectChanges después de recibirla.
    responder({ horarios: ['09:00', '09:30'], repetida: false });
    await Promise.resolve();
    await fixture.whenStable();
    expect(disponibilidad).toHaveBeenCalledWith(profesional.id, '2030-01-03');
    expect(select.disabled).toBe(false);
    expect(Array.from(select.querySelectorAll('ion-select-option')).map(opcion => opcion.textContent?.trim())).toEqual(['09:00', '09:30']);
    expect(fixture.nativeElement.textContent).not.toContain('Selecciona la prestación');
    expect(fixture.nativeElement.textContent).not.toContain('No hay horas disponibles');
  });

  it('muestra la consulta pendiente y espera su respuesta antes de permitir reservar', async () => {
    const { fixture, responder } = await consultaPendiente();
    expect(fixture.nativeElement.textContent).toContain('Consultando horarios');
    expect(fixture.nativeElement.textContent).not.toContain('No hay horas disponibles');
    expect(fixture.nativeElement.querySelector('ion-button[type="submit"]').disabled).toBe(true);
    await fixture.componentInstance.reservar();
    expect(fixture.componentInstance.error()).toBe('');
    responder({ horarios: ['09:00'], repetida: false });
    await Promise.resolve();
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).not.toContain('Consultando horarios');
    expect(fixture.nativeElement.querySelector('ion-button[type="submit"]').disabled).toBe(false);
  });

  it('muestra un día sin horas solamente después de una respuesta vacía', async () => {
    const { fixture, responder, select } = await consultaPendiente();
    responder({ horarios: [], repetida: false });
    await Promise.resolve();
    await fixture.whenStable();
    expect(select.disabled).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('No hay horas disponibles');
    expect(fixture.nativeElement.textContent).not.toContain('Consultando horarios');
  });

  it('muestra el conflicto de cita repetida al llegar la respuesta', async () => {
    const { fixture, responder } = await consultaPendiente();
    responder({ horarios: [], repetida: true });
    await Promise.resolve();
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Ya tienes una cita con este profesional');
    expect(fixture.nativeElement.querySelector('ion-button[type="submit"]').disabled).toBe(true);
  });

  it('distingue una consulta fallida de un día sin disponibilidad', async () => {
    const { fixture, rechazar, select } = await consultaPendiente();
    rechazar(new Error('Sin conexión'));
    await Promise.resolve();
    await fixture.whenStable();
    expect(select.disabled).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('No pudimos consultar los horarios');
    expect(fixture.nativeElement.textContent).not.toContain('No hay horas disponibles');
    expect(fixture.nativeElement.textContent).not.toContain('Consultando horarios');
  });

  it('conserva los horarios del último profesional si las respuestas llegan desordenadas', async () => {
    const { fixture, responder, select } = await consultaPendiente();
    let responderSegunda!: (value: { horarios: string[]; repetida: boolean }) => void;
    disponibilidad.mockReturnValueOnce(new Promise(resolve => { responderSegunda = resolve; }));
    fixture.debugElement.query(By.css('ion-select[name="profesional"]')).triggerEventHandler('ngModelChange', 'diego');
    await fixture.whenStable();
    responderSegunda({ horarios: ['15:00'], repetida: false });
    await Promise.resolve();
    await fixture.whenStable();
    responder({ horarios: ['09:00'], repetida: false });
    await Promise.resolve();
    await fixture.whenStable();
    expect(Array.from(select.querySelectorAll('ion-select-option')).map(opcion => opcion.textContent?.trim())).toEqual(['15:00']);
  });

  it('ignora la respuesta de una consulta iniciada antes de salir y volver a la pantalla', async () => {
    const { fixture, responder } = await consultaPendiente();
    fixture.componentInstance.ionViewWillLeave();
    fixture.componentInstance.ionViewWillEnter();
    await fixture.whenStable();
    responder({ horarios: ['09:00'], repetida: false });
    await Promise.resolve();
    await fixture.whenStable();
    expect(fixture.componentInstance.horarios()).toEqual([]);
    expect(fixture.nativeElement.querySelectorAll('ion-select[name="hora"] ion-select-option')).toHaveLength(0);
  });
});
