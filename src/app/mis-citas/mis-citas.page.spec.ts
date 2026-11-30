import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { SesionService } from '../acceso/sesion.service';
import { Cita, CitasService } from '../agenda/citas.service';
import { RouterModule } from '@angular/router';
import { MisCitasPageModule } from './mis-citas.module';
import { MisCitasPage } from './mis-citas.page';

describe('MisCitasPage', () => {
  const citas = signal<Cita[]>([]);
  beforeEach(async () => {
    const datos = {usuario:'ana01',profesionalId:'camila',profesional:'Dra. Camila',prestacionId:'evaluacion',prestacion:'Evaluación',fecha:'2030-01-01',hora:'09:00'};
    citas.set([{...datos,id:'confirmada1',estado:'Confirmada'},{...datos,id:'cancelada2',estado:'Cancelada'}]);
    await TestBed.configureTestingModule({
      imports: [MisCitasPageModule, RouterModule.forRoot([])],
      providers: [
        {provide: SesionService, useValue: {perfil: () => null}},
        {provide: CitasService, useValue: {misCitas: citas}},
      ],
    }).compileComponents();
  });

  it('should create', () => {
    const fixture = TestBed.createComponent(MisCitasPage);
    fixture.detectChanges();
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('filtra los estados sin eliminar registros del historial', () => {
    const pagina = TestBed.createComponent(MisCitasPage).componentInstance;
    expect(pagina.citasFiltradas()).toHaveLength(2);
    pagina.filtroEstado.set('Confirmada');
    expect(pagina.citasFiltradas().map(c=>c.id)).toEqual(['confirmada1']);
    pagina.filtroEstado.set('Cancelada');
    expect(pagina.citasFiltradas().map(c=>c.id)).toEqual(['cancelada2']);
    expect(citas()).toHaveLength(2);
  });

  it('mantiene abierto el detalle cuando la cancelación saca la cita del filtro de confirmadas', () => {
    const pagina = TestBed.createComponent(MisCitasPage).componentInstance;
    pagina.filtroEstado.set('Confirmada'); pagina.abrirDetalle('confirmada1');
    citas.update(valores=>valores.map(c=>c.id==='confirmada1'?{...c,estado:'Cancelada'}:c));
    expect(pagina.citasFiltradas()).toEqual([]);
    expect(pagina.detalle()).toMatchObject({id:'confirmada1',estado:'Cancelada'});
    pagina.filtroEstado.set('Todas');
    expect(pagina.citasFiltradas()).toHaveLength(2);
  });
});
