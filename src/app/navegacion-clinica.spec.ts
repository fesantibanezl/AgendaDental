import { DBTask } from './persistencia/dbtask.service';
import { CatalogoService } from './agenda/catalogo.service';
import { CitasService } from './agenda/citas.service';
import { AntecedentesService } from './agenda/antecedentes.service';
import { PRESTACIONES, PROFESIONALES } from './agenda/catalogo';
import { computed, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { IonicModule } from '@ionic/angular/lazy';
import { SesionService, type PerfilPaciente } from './acceso/sesion.service';
import { AppRoutingModule } from './app-routing.module';
import { HomePage } from './home/home.page';
import { ProfesionalesPage } from './profesionales/profesionales.page';
import { ReservarCitaPage } from './reservar-cita/reservar-cita.page';
import { PerfilPage } from './perfil/perfil.page';
import { PerfilApiService } from './api/perfil-api.service';
import { FotoPerfilService } from './components/foto-perfil/foto-perfil.service';
import { of } from 'rxjs';

describe('navegación clínica', () => {
  const perfil = signal<PerfilPaciente | null>(null);
  const paciente: PerfilPaciente = {
    usuario: 'ana01', nombre: 'Ana', apellido: 'Prueba', correo: 'ana@example.com',
  };
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    perfil.set(null);
    localStorage.removeItem('agendadental.citas.v1');
    await TestBed.configureTestingModule({
      imports: [AppRoutingModule, IonicModule.forRoot({ animated: false })],
      providers: [
        {provide: FotoPerfilService, useValue: {foto: () => null, ocupado: () => false, error: () => '', mensaje: () => ''}},
        {provide: PerfilApiService, useValue: {consultar: () => of(false)}},
        {provide: DBTask, useValue: {}},
        {provide: CatalogoService, useValue: {profesionales: () => PROFESIONALES, prestaciones: () => PRESTACIONES}},
        {provide: CitasService, useValue: {misCitas: () => [], sincronizar: async () => undefined}},
        {provide: AntecedentesService, useValue: {seleccionado: () => 'camila', experienciasDe: () => [], certificacionesDe: () => []}},
        { provide: SesionService, useValue: { perfil, verificarSesion: async () => perfil(), inicializar: async () => undefined, esGestion: computed(() => perfil()?.rol === 'gestion') } }],
    }).compileComponents();
    harness = await RouterTestingHarness.create();
  });

  afterEach(() => localStorage.removeItem('agendadental.citas.v1'));

  it.each(['/home', '/perfil', '/mapa', '/usuarios-api', '/profesionales', '/home/mis-datos', '/home/experiencia-laboral', '/home/certificaciones'])('envía al login el acceso sin sesión a %s', async ruta => {
    await harness.navigateByUrl(ruta);
    expect(TestBed.inject(Router).url).toBe('/login');
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toContain('Agenda Dental');
  });

  it('permite abrir Inicio y consultar el equipo filtrado con una sesión activa', async () => {
    perfil.set(paciente);
    const home = await harness.navigateByUrl('/home', HomePage);
    await home.ionViewWillEnter();
    expect(home.perfil()?.nombre).toBe('Ana');

    const equipo = await harness.navigateByUrl('/profesionales', ProfesionalesPage);
    expect(equipo.profesionales()).toHaveLength(5);
    equipo.filtro.set('ortodoncia');
    harness.detectChanges();
    expect(harness.routeNativeElement?.querySelector('ion-card-title')?.textContent).toBe('Dra. Valentina Isabel Rojas Pérez');
    expect(equipo.profesionales()).toHaveLength(1);
  });

  it('muestra los accesos de Inicio sin el formulario del paciente y abre la categoría profesional', async () => {
    perfil.set(paciente);
    await harness.navigateByUrl('/home', HomePage);
    expect(TestBed.inject(Router).url).toBe('/home');
    expect(harness.routeNativeElement?.querySelector('app-mis-datos')).toBeNull();
    expect(harness.routeNativeElement?.querySelector('form')).toBeNull();
    expect(harness.routeNativeElement?.querySelector('a[href="/usuarios-api"], ion-button[href="/usuarios-api"]')).toBeNull();
    expect(harness.routeNativeElement?.querySelector('app-experiencia-laboral')).toBeNull();
    expect(harness.routeNativeElement?.querySelector('app-certificaciones')).toBeNull();
    expect(harness.routeNativeElement?.querySelector('ion-segment')).toBeNull();
    const acceso = harness.routeNativeElement?.querySelector<HTMLAnchorElement>('a[href="/profesionales"]');
    expect(acceso?.textContent).toContain('Profesionales y certificaciones');
    acceso!.click();
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(TestBed.inject(Router).url).toBe('/profesionales');
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('Profesionales y certificaciones');
  });

  it('abre los datos del paciente exclusivamente desde Mi perfil y permite volver a Inicio', async () => {
    perfil.set(paciente);
    await harness.navigateByUrl('/home', HomePage);
    const acceso = harness.routeNativeElement?.querySelector<HTMLAnchorElement>('a[href="/perfil"]');
    expect(acceso?.textContent).toContain('Mi perfil');
    acceso!.click();
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(TestBed.inject(Router).url).toBe('/perfil');
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('Mi perfil');
    expect(harness.routeNativeElement?.querySelector('app-mis-datos')).not.toBeNull();
    expect(harness.routeNativeElement?.querySelector('form')).not.toBeNull();
    await harness.navigateByUrl('/home', HomePage);
    expect(harness.routeNativeElement?.querySelector('app-mis-datos')).toBeNull();
  });

  it('redirige el enlace antiguo de datos del paciente a Mi perfil', async () => {
    perfil.set(paciente);
    await harness.navigateByUrl('/home/mis-datos', PerfilPage);
    expect(TestBed.inject(Router).url).toBe('/perfil');
    expect(harness.routeNativeElement?.querySelector('app-mis-datos')).not.toBeNull();
  });

  it('redirige la antigua pantalla de demostración a Mi perfil sin mostrar usuarios ajenos', async () => {
    perfil.set(paciente);
    await harness.navigateByUrl('/usuarios-api', PerfilPage);
    expect(TestBed.inject(Router).url).toBe('/perfil');
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('Mi perfil');
  });

  it.each(['/home/experiencia-laboral', '/home/certificaciones'])('redirige el enlace antiguo %s a la categoría profesional', async ruta => {
    perfil.set(paciente);
    await harness.navigateByUrl(ruta, ProfesionalesPage);
    expect(TestBed.inject(Router).url).toBe('/profesionales');
    expect(harness.routeNativeElement?.querySelector('app-home')).toBeNull();
  });

  it('abre una ficha por enlace directo y permite volver al catálogo sin salir de la categoría', async () => {
    perfil.set(paciente);
    await harness.navigateByUrl('/profesionales?profesional=sofia', ProfesionalesPage);
    const ficha = harness.routeNativeElement?.querySelector('.ficha-profesional');
    expect(ficha?.textContent).toContain('Sofía Belén Muñoz Castro');
    expect(ficha?.querySelector('app-experiencia-laboral')).not.toBeNull();
    expect(ficha?.querySelector('app-certificaciones')).not.toBeNull();
    const volver = Array.from(harness.routeNativeElement!.querySelectorAll<HTMLElement>('ion-button'))
      .find(boton => boton.textContent?.trim() === 'Volver al equipo');
    volver!.click();
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(TestBed.inject(Router).url).toBe('/profesionales');
    expect(harness.routeNativeElement?.querySelector('.ficha-profesional')).toBeNull();
    expect(harness.routeNativeElement?.querySelectorAll('ion-card')).toHaveLength(5);
  });

  it('combina búsqueda sin tildes con prestación y conserva las opciones de reserva del profesional', async () => {
    perfil.set(paciente);
    const equipo = await harness.navigateByUrl('/profesionales', ProfesionalesPage);
    equipo.busqueda.set('  NICOLAS  ');
    expect(equipo.profesionales().map(p=>p.id)).toEqual(['nicolas']);
    equipo.filtro.set('restauracion');
    expect(equipo.profesionales()[0].prestaciones.map(p=>p.id)).toEqual(['restauracion']);
    equipo.filtro.set('ortodoncia');
    expect(equipo.profesionales()).toEqual([]);
    equipo.filtro.set(''); equipo.busqueda.set('');
    expect(equipo.profesionales()).toHaveLength(5);
  });

  it('permite buscar la especialidad sin modificar el catálogo o la ficha completa', async () => {
    perfil.set(paciente);
    const equipo = await harness.navigateByUrl('/profesionales', ProfesionalesPage);
    equipo.busqueda.set('odontopediatria');
    expect(equipo.profesionales().map(p=>p.id)).toEqual(['sofia']);
    equipo.seleccionado.set('sofia');
    expect(equipo.fichaSeleccionada()?.nombreCompleto).toBe('Sofía Belén Muñoz Castro');
    expect(PROFESIONALES).toHaveLength(5);
  });

  it.each(['/no-existe', '/home/no-existe', '/perfil/no-existe'])('muestra 404 sin sesión para %s y protege el regreso a Inicio', async ruta => {
    await harness.navigateByUrl(ruta);
    expect(TestBed.inject(Router).url).toBe('/no-encontrada');
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('Página no encontrada');
    await harness.navigateByUrl('/home');
    expect(TestBed.inject(Router).url).toBe('/login');
  });

  it('permite regresar desde 404 a Inicio con sesión y restringe Login y Registro', async () => {
    perfil.set(paciente);
    await harness.navigateByUrl('/home/ruta-invalida');
    expect(TestBed.inject(Router).url).toBe('/no-encontrada');
    for (const ruta of ['/home','/login','/registro']) {
      await harness.navigateByUrl(ruta);
      expect(TestBed.inject(Router).url).toBe('/home');
    }
  });

  it('precarga una combinación válida del catálogo sin elegir la fecha ni la hora por el paciente', async () => {
    perfil.set(paciente);
    const reserva = await harness.navigateByUrl(
      '/reservar-cita?profesional=valentina&prestacion=ortodoncia', ReservarCitaPage);
    reserva.ionViewWillEnter();
    expect(reserva.prestacion).toBe('ortodoncia');
    expect(reserva.profesional).toBe('valentina');
    expect(reserva.fecha).toBeNull();
    expect(reserva.hora).toBe('');
  });

  it('descarta un profesional que no ofrece la prestación solicitada por URL', async () => {
    perfil.set(paciente);
    const reserva = await harness.navigateByUrl(
      '/reservar-cita?profesional=camila&prestacion=ortodoncia', ReservarCitaPage);
    reserva.ionViewWillEnter();
    expect(reserva.prestacion).toBe('ortodoncia');
    expect(reserva.profesional).toBe('');
    expect(reserva.horarios()).toEqual([]);
  });

  it('descarta identificadores inexistentes y permite comenzar una reserva nueva sin parámetros', async () => {
    perfil.set(paciente);
    const invalida = await harness.navigateByUrl(
      '/reservar-cita?profesional=inexistente&prestacion=inexistente', ReservarCitaPage);
    invalida.ionViewWillEnter();
    expect(invalida.prestacion).toBe('');
    expect(invalida.profesional).toBe('');

    await harness.navigateByUrl('/profesionales', ProfesionalesPage);
    const nueva = await harness.navigateByUrl('/reservar-cita', ReservarCitaPage);
    nueva.ionViewWillEnter();
    expect(nueva.prestacion).toBe('');
    expect(nueva.profesional).toBe('');
  });
});
