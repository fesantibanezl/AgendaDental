import { PerfilPaciente, SesionService } from '../acceso/sesion.service';
import { signal } from '@angular/core';
import { By } from '@angular/platform-browser';
import { TestBed } from '@angular/core/testing';
import { RouterModule } from '@angular/router';
import { PerfilPageModule } from './perfil.module';
import { PerfilPage } from './perfil.page';
import { PerfilApiService } from '../api/perfil-api.service';
import { FotoPerfilService } from '../components/foto-perfil/foto-perfil.service';
import { Observable, of, Subject } from 'rxjs';
import { vi } from 'vitest';
import { MisDatosComponent } from '../components/mis-datos/mis-datos.component';

describe('PerfilPage', () => {
  const perfil = signal<PerfilPaciente | null>(null);
  const consultar = vi.fn<() => Observable<boolean>>();
  beforeEach(async () => {
    perfil.set(null);
    consultar.mockReset().mockReturnValue(of(false));
    await TestBed.configureTestingModule({
      imports: [PerfilPageModule, RouterModule.forRoot([])],
      providers: [{provide: SesionService, useValue: {perfil}},
        {provide: FotoPerfilService, useValue: {foto: () => null, ocupado: () => false, error: () => '', mensaje: () => ''}},
        {provide: PerfilApiService, useValue: {consultar}}],
    }).compileComponents();
  });

  it('should create', () => {
    const fixture = TestBed.createComponent(PerfilPage);
    fixture.detectChanges();
    expect(fixture.componentInstance).toBeTruthy();
  });

  function abrirPerfil() {
    perfil.set({ usuario: 'dental07', nombre: 'Paciente', apellido: 'Demo', correo: 'dental07@example.com' });
    const fixture = TestBed.createComponent(PerfilPage);
    fixture.detectChanges();
    const datos = fixture.debugElement.query(By.directive(MisDatosComponent)).componentInstance as MisDatosComponent;
    return { fixture, datos };
  }

  it('evita consultas duplicadas y cancela la suscripción al destruir la página', () => {
    const respuesta = new Subject<boolean>();
    consultar.mockReturnValue(respuesta);
    const { fixture, datos } = abrirPerfil();
    datos.recargar();
    expect(consultar).toHaveBeenCalledTimes(1);
    expect(respuesta.observed).toBe(true);
    fixture.destroy();
    expect(respuesta.observed).toBe(false);
    expect(datos.cargando()).toBe(false);
  });

  it('distingue el perfil remoto inexistente de un fallo y conserva los datos locales', () => {
    const { datos } = abrirPerfil();
    expect(datos.borrador.nombre).toBe('Paciente');
    expect(datos.mensaje()).toContain('Guarda para sincronizarlos');
    expect(datos.error()).toBe('');
    expect(datos.cargando()).toBe(false);
  });

  it('informa un fallo de conexión sin borrar el perfil local ni anunciar éxito', () => {
    const respuesta = new Subject<boolean>();
    consultar.mockReturnValue(respuesta);
    const { datos } = abrirPerfil();
    respuesta.error(new Error('Sin conexión'));
    expect(datos.borrador.nombre).toBe('Paciente');
    expect(datos.error()).toContain('últimos datos guardados');
    expect(datos.mensaje()).toBe('');
    expect(datos.cargando()).toBe(false);
  });
});
