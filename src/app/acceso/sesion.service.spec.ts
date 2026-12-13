import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { SesionService, RutDuplicadoError, PerfilPaciente } from './sesion.service';
import { DBTask } from '../persistencia/dbtask.service';
import { ServidorService, ErrorServidor } from '../api/servidor.service';
describe('sesión autenticada por el servidor', () => {
  const datos = { usuario:'ana01',nombre:'Ana',apellido:'Prueba',correo:'ana@example.com',rut:'12345678-5',telefono:'+56912345678',fechaNacimiento:'2000-01-01',rol:'paciente' as const };
  let servicio: SesionService;
  let servidor: {perfil:ReturnType<typeof signal<PerfilPaciente|null>>;pedir:ReturnType<typeof vi.fn>;ingresar:ReturnType<typeof vi.fn>;verificar:ReturnType<typeof vi.fn>;salir:ReturnType<typeof vi.fn>};
  let db: {inicializar:ReturnType<typeof vi.fn>;guardarCacheRemota:ReturnType<typeof vi.fn>;estado:ReturnType<typeof signal<string>>;error:ReturnType<typeof signal<string>>};
  beforeEach(() => {
    servidor={perfil:signal<PerfilPaciente|null>(null),pedir:vi.fn().mockResolvedValue(datos),ingresar:vi.fn().mockResolvedValue(true),verificar:vi.fn().mockResolvedValue(datos),salir:vi.fn().mockResolvedValue(undefined)};
    db={inicializar:vi.fn().mockResolvedValue(undefined),guardarCacheRemota:vi.fn().mockResolvedValue(undefined),estado:signal('listo'),error:signal('')};
    TestBed.configureTestingModule({providers:[{provide:ServidorService,useValue:servidor},{provide:DBTask,useValue:db}]});
    servicio=TestBed.inject(SesionService);
  });
  it('normaliza usuario y solicita autenticación remota, sin validar una contraseña local',async()=>{
    expect(await servicio.ingresar(' ANA01 ','Prueba2026!')).toBe(true);
    expect(servidor.ingresar).toHaveBeenCalledWith('ana01','Prueba2026!');
  });
  it('rechaza datos de acceso inválidos antes de enviar la solicitud',async()=>{
    expect(await servicio.ingresar('ana 01','Prueba2026!')).toBe(false);
    expect(await servicio.ingresar('ana01','debil')).toBe(false);
    expect(servidor.ingresar).not.toHaveBeenCalled();
  });
  it('el registro transmite datos normalizados y fuerza rol paciente',async()=>{
    expect(await servicio.registrar({...datos,usuario:' ANA01 ',rol:'gestion'},'Prueba2026!')).toBe('creada');
    expect(servidor.pedir).toHaveBeenCalledWith('/auth/register','POST',expect.objectContaining({usuario:'ana01',rol:'paciente',clave:'Prueba2026!'}),false);
  });
  it('distingue usuario y RUT duplicados informados por el servidor',async()=>{
    for(const [codigo,resultado] of [['USUARIO_DUPLICADO','duplicada'],['RUT_DUPLICADO','rut-duplicado']]){
      servidor.pedir.mockRejectedValueOnce(new ErrorServidor(409,codigo,'Duplicado'));
      expect(await servicio.registrar(datos,'Prueba2026!')).toBe(resultado);
    }
  });
  it('propaga desconexiones sin crear una cuenta local ni simular ingreso',async()=>{
    servidor.ingresar.mockRejectedValue(new ErrorServidor(0,'SIN_CONEXION','Sin conexión'));
    await expect(servicio.ingresar('ana01','Prueba2026!')).rejects.toThrow('Sin conexión');
    expect(servicio.perfil()).toBeNull();
  });
  it('consulta la sesión del servidor y delega su revocación',async()=>{
    expect(await servicio.verificarSesion()).toEqual(datos);
    await servicio.salir(); expect(servidor.salir).toHaveBeenCalledOnce();
  });
  it('guarda el perfil remoto y una copia local conservando identidad y rol',async()=>{
    servidor.perfil.set(datos);
    const cambio={...datos,nombre:'Ana María',usuario:'otro01',rol:'gestion' as const};
    expect(await servicio.actualizarPerfil(cambio)).toBe(true);
    expect(servidor.pedir).toHaveBeenCalledWith('/me','PUT',expect.objectContaining({usuario:'ana01',rol:'paciente'}));
    expect(db.guardarCacheRemota).toHaveBeenCalledWith('ana01','perfil',datos);
  });
  it('rechaza RUT duplicado y conserva el perfil anterior',async()=>{
    servidor.perfil.set(datos);servidor.pedir.mockRejectedValue(new ErrorServidor(409,'RUT_DUPLICADO','Duplicado'));
    await expect(servicio.actualizarPerfil(datos)).rejects.toBeInstanceOf(RutDuplicadoError);
    expect(servicio.perfil()).toEqual(datos);
  });
});
