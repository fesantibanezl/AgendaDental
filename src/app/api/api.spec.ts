import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { vi } from 'vitest';
import { Api } from './api';
import { ServidorService } from './servidor.service';
describe('API del perfil propio',()=>{
  const perfil={usuario:'ana01',nombre:'Ana',apellido:'Prueba',correo:'ana@example.com'};
  let pedir:ReturnType<typeof vi.fn>;let api:Api;
  beforeEach(()=>{
    pedir=vi.fn().mockResolvedValue(perfil);
    TestBed.configureTestingModule({providers:[{provide:ServidorService,useValue:{apiUrl:'http://localhost:3000',perfil:signal(perfil),pedir}}]});
    api=TestBed.inject(Api);
  });
  it('consulta /me sin introducir un identificador ajeno en la URL',async()=>{
    expect((await firstValueFrom(api.obtener('ana01'))).id).toBe('ana01');
    expect(pedir).toHaveBeenCalledWith('/me');
  });
  it('rechaza la asociación de una respuesta a otra cuenta',async()=>{
    await expect(firstValueFrom(api.obtener('bea02'))).rejects.toMatchObject({estado:403});
  });
  it('modifica exclusivamente el perfil activo',async()=>{
    await expect(firstValueFrom(api.modificar('bea02',perfil))).rejects.toMatchObject({estado:403});
    expect(pedir).not.toHaveBeenCalled();
    await firstValueFrom(api.modificar('ana01',perfil));
    expect(pedir).toHaveBeenCalledWith('/me','PUT',perfil);
  });
});
