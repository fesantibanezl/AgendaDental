import { Injectable, inject } from '@angular/core';
import { Storage } from '@ionic/storage-angular';

export interface SesionGuardada { version: 2; userName: string; active: boolean }
export const CLAVE_SESION = 'agendadental.sesion.v2';
export const CLAVE_BASE_WEB = 'agendadental.sqlite.web.v1';

@Injectable({ providedIn: 'root' })
export class StorageService {
  private readonly storage = inject(Storage);
  private apertura?: Promise<Storage>;

  private abrir(): Promise<Storage> {
    return this.apertura ??= this.storage.create().catch(error => { this.apertura = undefined; throw error; });
  }
  async obtener<T>(clave: string): Promise<T | null> { return (await this.abrir()).get(clave); }
  async guardar<T>(clave: string, valor: T): Promise<void> { await (await this.abrir()).set(clave, valor); }
  async eliminar(clave: string): Promise<void> { await (await this.abrir()).remove(clave); }
}
