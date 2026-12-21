import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { PerfilPaciente, SesionService } from '../acceso/sesion.service';
import { DBTask } from '../persistencia/dbtask.service';
import { ErrorServidor, ServidorService } from '../api/servidor.service';
import { Cita, CitasService } from './citas.service';
describe('agenda confirmada por el servidor',()=>{
  const reserva={profesionalId:'camila',prestacionId:'evaluacion',fecha:'2035-01-03',hora:'09:00'};
  const cita:Cita={...reserva,id:'cita1',usuario:'ana01',profesional:'Dra. Camila',prestacion:'Evaluación',estado:'Confirmada'};
  let perfil:ReturnType<typeof signal<PerfilPaciente|null>>;
  let pedir:ReturnType<typeof vi.fn>,guardar:ReturnType<typeof vi.fn>,leer:ReturnType<typeof vi.fn>,servicio:CitasService;
  beforeEach(()=>{
    perfil=signal<PerfilPaciente|null>({usuario:'ana01',nombre:'Ana',apellido:'Prueba',correo:'ana@example.com'});
    pedir=vi.fn();guardar=vi.fn().mockResolvedValue(undefined);leer=vi.fn().mockResolvedValue([cita]);
    TestBed.configureTestingModule({providers:[
      {provide:SesionService,useValue:{perfil}},
      {provide:ServidorService,useValue:{pedir}},
      {provide:DBTask,useValue:{guardarCacheRemota:guardar,leerCacheRemota:leer}},
    ]});servicio=TestBed.inject(CitasService);
  });
  it('consulta disponibilidad compartida por profesional y fecha',async()=>{
    pedir.mockResolvedValue({horarios:['09:30'],repetida:false});
    expect(await servicio.disponibilidad('camila',reserva.fecha)).toEqual({horarios:['09:30'],repetida:false});
    expect(pedir).toHaveBeenCalledWith('/disponibilidad?profesionalId=camila&fecha=2035-01-03');
  });
  it('publica una reserva solo después de recibir confirmación del servidor',async()=>{
    pedir.mockResolvedValue(cita);expect(await servicio.reservar(reserva)).toBe('confirmada');expect(servicio.misCitas()).toEqual([cita]);
  });
  it('sin conexión no crea una cita confirmada local',async()=>{
    pedir.mockRejectedValue(new ErrorServidor(0,'SIN_CONEXION','Sin conexión'));
    await expect(servicio.reservar(reserva)).rejects.toThrow();expect(servicio.misCitas()).toEqual([]);
  });
  it('distingue duplicados propios y conflictos con otro paciente',async()=>{
    for(const [codigo,resultado] of [['CITA_DUPLICADA','duplicada'],['HORARIO_OCUPADO','ocupada']]){
      pedir.mockRejectedValueOnce(new ErrorServidor(409,codigo,'Conflicto'));expect(await servicio.reservar(reserva)).toBe(resultado);
    }
  });
  it('solo muestra la cuenta activa y conserva la copia para consulta',async()=>{
    pedir.mockResolvedValue([cita,{...cita,id:'ajena',usuario:'bea02'}]);await servicio.sincronizar();
    expect(servicio.misCitas()).toEqual([cita]);expect(guardar).toHaveBeenCalled();
    perfil.set(null);expect(servicio.misCitas()).toEqual([]);
  });
  it('lee la última copia ante desconexión y mantiene el aviso de fallo',async()=>{
    pedir.mockRejectedValue(new ErrorServidor(0,'SIN_CONEXION','Sin conexión'));
    await expect(servicio.sincronizar()).rejects.toThrow();expect(servicio.sinConexion()).toBe(true);expect(servicio.misCitas()).toEqual([cita]);
  });
  it('lee la última copia ante un 404 de la consulta sin tratarlo como desconexión', async () => {
    pedir.mockRejectedValue(new ErrorServidor(404, 'NO_ENCONTRADO', 'No encontrado'));
    await expect(servicio.sincronizar()).rejects.toMatchObject({ estado: 404 });
    expect(servicio.usandoCopia()).toBe(true);
    expect(servicio.sinConexion()).toBe(false);
    expect(servicio.misCitas()).toEqual([cita]);
  });
  it('cancela en el servidor y refleja su respuesta',async()=>{
    pedir.mockResolvedValueOnce([cita]);await servicio.sincronizar();
    pedir.mockResolvedValueOnce({...cita,estado:'Cancelada'});expect(await servicio.cancelar('cita1')).toBe(true);
    expect(servicio.misCitas()[0].estado).toBe('Cancelada');
    expect(await servicio.cancelar('ajena')).toBe(false);
  });
  it('no mezcla una respuesta pendiente con la cuenta que ingresó después',async()=>{
    let resolver!:(data:Cita[])=>void;pedir.mockReturnValue(new Promise<Cita[]>(r=>resolver=r));
    const pendiente=servicio.sincronizar();perfil.set({...perfil()!,usuario:'bea02'});resolver([cita]);await pendiente;
    expect(servicio.misCitas()).toEqual([]);expect(guardar).not.toHaveBeenCalled();
  });
});
