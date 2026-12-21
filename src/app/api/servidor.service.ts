import { Injectable, inject, signal } from '@angular/core';
import { environment } from '../../environments/environment';
import type { PerfilPaciente } from '../acceso/sesion.service';
import { CredencialRemota, SesionSeguraService } from './sesion-segura.service';

export class ErrorServidor extends Error {
  constructor(readonly estado: number, readonly codigo: string, mensaje: string) { super(mensaje); }
}
@Injectable({ providedIn: 'root' })
export class ServidorService {
  private readonly segura = inject(SesionSeguraService);
  private credencial: CredencialRemota | null = null;
  private preparacion?: Promise<void>;
  private configuracion?: Promise<string>;
  private revision = 0;
  readonly perfil = signal<PerfilPaciente | null>(null);
  readonly apiUrl = environment.apiUrl;

  private async url(): Promise<string> {
    return this.configuracion ??= (async () => {
      let value = this.apiUrl;
      if (!value) {
        const response = await fetch('assets/config/api.json', { cache: 'no-store' });
        if (response.ok) value = ((await response.json()) as { apiUrl?: string }).apiUrl || '';
      }
      const url = new URL(value);
      if (url.protocol !== 'https:' && (environment.production || !['localhost', '127.0.0.1'].includes(url.hostname))) throw new Error('API insegura');
      return url.href.replace(/\/$/, '');
    })().catch(() => {
      this.configuracion = undefined;
      throw new ErrorServidor(0, 'API_SIN_CONFIGURAR', 'El servicio todavía no está disponible. Inténtalo más tarde.');
    });
  }
  private async preparar(): Promise<void> {
    return this.preparacion ??= (async () => {
      const stored = await this.segura.obtener();
      if (stored && /^[A-Za-z0-9_-]{43}$/.test(stored.token) && Date.parse(stored.expira) > Date.now()) this.credencial = stored;
      else await this.segura.eliminar();
    })().catch(error => { this.preparacion = undefined; throw error; });
  }
  async pedir<T>(ruta: string, metodo = 'GET', datos?: unknown, autenticada = true): Promise<T> {
    await this.preparar();
    const revision = this.revision;
    if (autenticada && (!this.credencial || Date.parse(this.credencial.expira) <= Date.now())) {
      await this.olvidar();
      throw new ErrorServidor(401, 'SESION_INVALIDA', 'Ingresa nuevamente para continuar.');
    }
    const url = await this.url();
    let response: Response;
    try {
      response = await fetch(url + ruta, { method: metodo, cache: 'no-store', signal: AbortSignal.timeout(20000),
        headers: { 'Content-Type': 'application/json', ...(autenticada ? { Authorization: 'Bearer ' + this.credencial!.token } : {}) },
        ...(datos === undefined ? {} : { body: JSON.stringify(datos) }) });
    } catch { throw new ErrorServidor(0, 'SIN_CONEXION', 'No pudimos conectar con el servidor. Comprueba tu conexión e inténtalo nuevamente.'); }
    if (autenticada && revision !== this.revision) throw new ErrorServidor(401, 'SESION_CAMBIADA', 'La cuenta activa cambió. Vuelve a abrir esta pantalla.');
    if (response.status === 204) return undefined as T;
    if (!response.ok) {
      const body = await response.json().catch(() => null) as { codigo?: string; mensaje?: string } | null;
      if (autenticada && revision !== this.revision) throw new ErrorServidor(401, 'SESION_CAMBIADA', 'La cuenta activa cambió. Vuelve a abrir esta pantalla.');
      if (response.status === 401 && autenticada) await this.olvidar();
      throw new ErrorServidor(response.status, body?.codigo || 'ERROR_SERVIDOR', body?.mensaje || 'No pudimos completar la operación.');
    }
    const body = await response.json() as T;
    if (autenticada && revision !== this.revision) throw new ErrorServidor(401, 'SESION_CAMBIADA', 'La cuenta activa cambió. Vuelve a abrir esta pantalla.');
    return body;
  }
  async ingresar(usuario: string, clave: string): Promise<boolean> {
    try {
      const result = await this.pedir<CredencialRemota & { perfil: PerfilPaciente }>('/auth/login', 'POST', { usuario, clave }, false);
      try { await this.segura.guardar({ token: result.token, expira: result.expira }); }
      catch (error) {
        // Una sesión cuya persistencia falló tampoco debe quedar activa en el servidor.
        const url = await this.url();
        await fetch(url + '/auth/logout', { method: 'POST', headers: { Authorization: 'Bearer ' + result.token }, signal: AbortSignal.timeout(5000) }).catch(() => undefined);
        throw error;
      }
      this.revision++;
      this.credencial = { token: result.token, expira: result.expira };
      this.perfil.set(result.perfil);
      return true;
    } catch (error) { if (error instanceof ErrorServidor && error.estado === 401) return false; throw error; }
  }
  async verificar(): Promise<PerfilPaciente | null> {
    await this.preparar();
    if (!this.credencial) return null;
    const revision = this.revision;
    try {
      const result = await this.pedir<PerfilPaciente>('/me');
      this.perfil.set(result);
      return result;
    } catch (error) {
      if (error instanceof ErrorServidor && error.estado === 401) return null;
      if (error instanceof ErrorServidor && error.codigo === 'SIN_CONEXION' &&
          revision === this.revision && this.credencial && Date.parse(this.credencial.expira) > Date.now()) {
        return this.perfil();
      }
      throw error;
    }
  }
  async olvidar(): Promise<void> {
    this.revision++; this.credencial = null; this.perfil.set(null);
    await this.segura.eliminar();
  }
  async salir(): Promise<void> {
    try { await this.pedir('/auth/logout', 'POST'); }
    finally { await this.olvidar(); }
  }
}
