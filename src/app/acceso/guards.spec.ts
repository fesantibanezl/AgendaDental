import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterModule, RouterStateSnapshot, UrlTree } from '@angular/router';
import { vi } from 'vitest';
import { requiereSesion } from './requiere-sesion';
import { soloInvitados } from './solo-invitados';
import { PerfilPaciente, SesionService } from './sesion.service';

describe('guards de sesión persistida', () => {
  const verificarSesion = vi.fn<() => Promise<PerfilPaciente | null>>();
  const paciente: PerfilPaciente = {usuario:'ana01',nombre:'Ana',apellido:'Prueba',correo:'ana@example.com'};
  const ruta = {} as ActivatedRouteSnapshot;
  const estado = {url:'/perfil'} as RouterStateSnapshot;
  beforeEach(() => {
    verificarSesion.mockReset().mockResolvedValue(null);
    TestBed.configureTestingModule({imports:[RouterModule.forRoot([])],providers:[
      {provide:SesionService,useValue:{verificarSesion,perfil:()=>paciente}},
    ]});
  });
  it('espera a comprobar el almacenamiento antes de autorizar', async () => {
    let resolver!: (perfil: PerfilPaciente) => void;
    verificarSesion.mockReturnValue(new Promise(resolve=>{resolver=resolve;}));
    const resultado = TestBed.runInInjectionContext(()=>requiereSesion(ruta,estado));
    let termino = false;
    void Promise.resolve(resultado).then(()=>{termino=true;});
    await Promise.resolve();
    expect(termino).toBe(false);
    resolver(paciente);
    expect(await resultado).toBe(true);
  });
  it('rechaza el perfil en caché cuando no hay una sesión persistida válida', async () => {
    const resultado = await TestBed.runInInjectionContext(()=>requiereSesion(ruta,estado));
    expect(TestBed.inject(Router).serializeUrl(resultado as UrlTree)).toBe('/login');
  });
  it('envía una sesión activa desde el acceso o registro a Home', async () => {
    verificarSesion.mockResolvedValue(paciente);
    const resultado = await TestBed.runInInjectionContext(()=>soloInvitados(ruta,estado));
    expect(TestBed.inject(Router).serializeUrl(resultado as UrlTree)).toBe('/home');
  });
  it('permite el acceso de invitados y no entra en bucle ante un fallo de almacenamiento', async () => {
    expect(await TestBed.runInInjectionContext(()=>soloInvitados(ruta,estado))).toBe(true);
    verificarSesion.mockRejectedValue(new Error('Lectura no disponible'));
    expect(await TestBed.runInInjectionContext(()=>soloInvitados(ruta,estado))).toBe(true);
    const resultado = await TestBed.runInInjectionContext(()=>requiereSesion(ruta,estado));
    expect(TestBed.inject(Router).serializeUrl(resultado as UrlTree)).toBe('/login');
  });
});
