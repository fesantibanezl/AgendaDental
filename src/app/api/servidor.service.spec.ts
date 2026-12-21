import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { ServidorService } from './servidor.service';
import { SesionSeguraService, CredencialRemota } from './sesion-segura.service';
describe('transporte autenticado y revocación',()=>{
  const token='a'.repeat(43),perfil={usuario:'ana01',nombre:'Ana',apellido:'Prueba',correo:'ana@example.com',rol:'paciente'};
  let credencial:CredencialRemota|null,segura:{obtener:ReturnType<typeof vi.fn>;guardar:ReturnType<typeof vi.fn>;eliminar:ReturnType<typeof vi.fn>},fetchMock:ReturnType<typeof vi.fn>,servicio:ServidorService;
  const response=(body:unknown,status=200)=>({ok:status>=200&&status<300,status,json:async()=>body});
  beforeEach(()=>{
    credencial={token,expira:new Date(Date.now()+3600000).toISOString()};
    segura={obtener:vi.fn(async()=>credencial),guardar:vi.fn().mockResolvedValue(undefined),eliminar:vi.fn().mockResolvedValue(undefined)};
    fetchMock=vi.fn().mockResolvedValue(response(perfil));vi.stubGlobal('fetch',fetchMock);
    TestBed.configureTestingModule({providers:[{provide:SesionSeguraService,useValue:segura}]});servicio=TestBed.inject(ServidorService);
  });
  afterEach(()=>vi.unstubAllGlobals());
  it('adjunta el token en Authorization y recupera el perfil del servidor',async()=>{
    expect((await servicio.verificar())?.usuario).toBe('ana01');
    expect(fetchMock).toHaveBeenCalledWith('http://localhost:3000/me',expect.objectContaining({headers:expect.objectContaining({Authorization:'Bearer '+token})}));
  });
  it('elimina la autorización local ante un token rechazado',async()=>{
    fetchMock.mockResolvedValue(response({codigo:'SESION_INVALIDA',mensaje:'Venció'},401));
    expect(await servicio.verificar()).toBeNull();expect(segura.eliminar).toHaveBeenCalled();expect(servicio.perfil()).toBeNull();
  });
  it('no envía un token que ya venció',async()=>{
    credencial={token,expira:'2000-01-01T00:00:00Z'};expect(await servicio.verificar()).toBeNull();expect(fetchMock).not.toHaveBeenCalled();
  });
  it('un login público no envía credenciales de la sesión anterior',async()=>{
    fetchMock.mockResolvedValue(response({...credencial,perfil}));
    expect(await servicio.ingresar('ana01','fixture-unitario')).toBe(true);
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBeUndefined();
    expect(segura.guardar).toHaveBeenCalledWith(credencial);
  });
  it('no informa una sesión persistida si falla el almacenamiento seguro',async()=>{
    fetchMock.mockResolvedValue(response({...credencial,perfil}));segura.guardar.mockRejectedValue(new Error('Almacén cerrado'));
    await expect(servicio.ingresar('ana01','fixture-unitario')).rejects.toThrow('Almacén cerrado');
    expect(servicio.perfil()).toBeNull();expect(fetchMock.mock.calls[1][0]).toContain('/auth/logout');
  });
  it('una desconexión no repite automáticamente las escrituras',async()=>{
    fetchMock.mockRejectedValue(new Error('Offline'));await expect(servicio.pedir('/citas','POST',{})).rejects.toMatchObject({codigo:'SIN_CONEXION'});
    expect(fetchMock).toHaveBeenCalledOnce();
  });
  it('mantiene accesible el perfil de la sesión vigente cuando se pierde la conexión', async () => {
    await servicio.verificar();
    fetchMock.mockRejectedValue(new Error('Offline'));
    await expect(servicio.verificar()).resolves.toMatchObject({ usuario: 'ana01' });
  });
  it('una credencial almacenada sin un perfil validado no abre la sesión sin conexión', async () => {
    fetchMock.mockRejectedValue(new Error('Offline'));
    await expect(servicio.verificar()).resolves.toBeNull();
  });
  it('conserva el estado HTTP si la respuesta de error no contiene JSON', async () => {
    fetchMock.mockResolvedValue(new Response('<h1>No encontrado</h1>', { status: 404 }));
    await expect(servicio.pedir('/citas')).rejects.toMatchObject({ estado: 404 });
  });
  it('una consulta pendiente no vuelve a activar la cuenta después del cierre',async()=>{
    let resolver!:(r:unknown)=>void;fetchMock.mockReturnValueOnce(new Promise(r=>resolver=r));
    const pendiente=servicio.verificar();await vi.waitFor(()=>expect(fetchMock).toHaveBeenCalledOnce());
    await servicio.olvidar();resolver(response(perfil));expect(await pendiente).toBeNull();expect(servicio.perfil()).toBeNull();
  });
});
