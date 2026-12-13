import { Injectable } from '@angular/core';
import { Capacitor } from '@capacitor/core';

export interface CredencialRemota { token: string; expira: string }
const CLAVE = 'agendadental.sesion.servidor.v1';
@Injectable({ providedIn: 'root' })
export class SesionSeguraService {
  async obtener(): Promise<CredencialRemota | null> {
    if (Capacitor.isNativePlatform()) {
      const { SecureStorage } = await import('@aparajita/capacitor-secure-storage');
      return await SecureStorage.get(CLAVE) as CredencialRemota | null;
    }
    const raw = sessionStorage.getItem(CLAVE);
    try { return raw ? JSON.parse(raw) as CredencialRemota : null; }
    catch { sessionStorage.removeItem(CLAVE); return null; }
  }
  async guardar(value: CredencialRemota): Promise<void> {
    if (Capacitor.isNativePlatform()) {
      const { SecureStorage } = await import('@aparajita/capacitor-secure-storage');
      await SecureStorage.set(CLAVE, { token: value.token, expira: value.expira });
    } else sessionStorage.setItem(CLAVE, JSON.stringify(value));
  }
  async eliminar(): Promise<void> {
    if (Capacitor.isNativePlatform()) {
      const { SecureStorage } = await import('@aparajita/capacitor-secure-storage');
      await SecureStorage.remove(CLAVE);
    } else sessionStorage.removeItem(CLAVE);
  }
}
