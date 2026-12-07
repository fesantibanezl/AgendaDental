import { TestBed } from '@angular/core/testing';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import initSqlJs from 'sql.js';
import { vi } from 'vitest';
import { ABRIR_CONEXION } from './conexion';
import { MotorWeb } from './motor-sql';
import { StorageService } from './storage.service';
import { DBTask } from './dbtask.service';
import { verificarClave } from './credenciales';
import type { PerfilPaciente } from '../acceso/sesion.service';

// Datos exclusivos de pruebas: nunca se importan desde la aplicación.
export async function crearCuentaPrueba(
  perfil: PerfilPaciente = { usuario: 'dental07', nombre: 'Paciente', apellido: 'Demo', correo: 'paciente@example.com' },
  clave = 'ClaveUnit2026!',
): Promise<void> {
  const sal = Array.from(crypto.getRandomValues(new Uint8Array(16)));
  await TestBed.inject(DBTask).crearCuenta(perfil, { sal, verificador: await verificarClave(clave, sal) });
}

export class StoragePrueba {
  readonly datos = new Map<string, unknown>();
  falla?: (clave: string, valor: unknown) => boolean;
  async obtener<T>(clave: string): Promise<T | null> { return structuredClone(this.datos.get(clave) ?? null) as T | null; }
  async guardar<T>(clave: string, valor: T): Promise<void> {
    if (this.falla?.(clave, valor)) throw new Error('Almacenamiento no disponible');
    this.datos.set(clave, structuredClone(valor));
  }
  async eliminar(clave: string): Promise<void> { this.datos.delete(clave); }
}

export async function prepararPersistencia(storage = new StoragePrueba()) {
  const SQL = await initSqlJs({ wasmBinary: Uint8Array.from(readFileSync(resolve('node_modules/sql.js/dist/sql-wasm.wasm'))).buffer });
  const motor = new MotorWeb(SQL, storage as unknown as StorageService);
  await motor.abrir();
  vi.stubGlobal('fetch', vi.fn(async (url: URL) => ({
    ok: true, text: async () => readFileSync(resolve('src/assets/db', url.pathname.split('/').pop()!), 'utf8'),
  })));
  TestBed.configureTestingModule({ providers: [
    { provide: StorageService, useValue: storage }, { provide: ABRIR_CONEXION, useValue: async () => motor },
  ] });
  return { storage, motor };
}
