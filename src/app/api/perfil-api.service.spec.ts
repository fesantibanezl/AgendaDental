import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { vi } from 'vitest';
import { PerfilApiService } from './perfil-api.service';
import { SesionService } from '../acceso/sesion.service';
describe('perfil con identidad remota',()=>{
  let verificar:ReturnType<typeof vi.fn>,guardar:ReturnType<typeof vi.fn>,servicio:PerfilApiService;
  const datos={nombre:'Ana',apellido:'Prueba',correo:'ana@example.com'};
  beforeEach(()=>{
    verificar=vi.fn().mockResolvedValue({...datos,usuario:'ana01'});guardar=vi.fn().mockResolvedValue(true);
    TestBed.configureTestingModule({providers:[{provide:SesionService,useValue:{verificarSesion:verificar,actualizarPerfil:guardar}}]});
    servicio=TestBed.inject(PerfilApiService);
  });
  it('consulta solo después de suscribirse',async()=>{
    const consulta=servicio.consultar();expect(verificar).not.toHaveBeenCalled();
    expect(await firstValueFrom(consulta)).toBe(true);
  });
  it('no informa éxito si no hay sesión',async()=>{verificar.mockResolvedValue(null);expect(await firstValueFrom(servicio.consultar())).toBe(false);});
  it('envía la edición al servicio autenticado',async()=>{await servicio.guardar(datos);expect(guardar).toHaveBeenCalledWith(datos);});
  it('propaga fallos del servidor y datos inválidos',async()=>{
    guardar.mockResolvedValueOnce(false);await expect(servicio.guardar(datos)).rejects.toThrow('Revisa');
    guardar.mockRejectedValueOnce(new Error('Sin conexión'));await expect(servicio.guardar(datos)).rejects.toThrow('Sin conexión');
  });
});
