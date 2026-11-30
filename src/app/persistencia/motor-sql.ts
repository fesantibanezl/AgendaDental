import type { SQLiteObject } from '@awesome-cordova-plugins/sqlite/ngx';
import type { Database, SqlJsStatic } from 'sql.js';
import { AlmacenamientoSesionError } from './errores';
import { CLAVE_BASE_WEB, StorageService } from './storage.service';

export type ValorSQL = string | number | null;
export type FilaSQL = Record<string, ValorSQL>;
export interface SentenciaSQL { sql: string; params?: ValorSQL[] }
export interface MotorSQL {
  consultar(sql: string, params?: ValorSQL[]): Promise<FilaSQL[]>;
  lote(sentencias: SentenciaSQL[]): Promise<void>;
  cerrar(): Promise<void>;
}

export class MotorNativo implements MotorSQL {
  constructor(private readonly db: SQLiteObject) {}
  async consultar(sql: string, params: ValorSQL[] = []): Promise<FilaSQL[]> {
    const resultado = await this.db.executeSql(sql, params);
    return Array.from({ length: resultado.rows.length }, (_, i) => resultado.rows.item(i) as FilaSQL);
  }
  async lote(sentencias: SentenciaSQL[]): Promise<void> {
    await this.db.sqlBatch(sentencias.map(s => [s.sql, s.params ?? []]));
  }
  async cerrar(): Promise<void> { await this.db.close(); }
}

// El mismo SQL en navegador. El archivo exportado se confirma en Ionic Storage.
export class MotorWeb implements MotorSQL {
  private db!: Database;
  constructor(private readonly SQL: SqlJsStatic, private readonly storage: StorageService) {}
  async abrir(): Promise<void> {
    const guardado = await this.storage.obtener<number[]>(CLAVE_BASE_WEB);
    if (guardado !== null && (!Array.isArray(guardado) || !guardado.length ||
      !guardado.every(byte => Number.isInteger(byte) && byte >= 0 && byte <= 255))) {
      throw new AlmacenamientoSesionError('El archivo local de la base no puede leerse.');
    }
    this.db = new this.SQL.Database(guardado ? Uint8Array.from(guardado) : undefined);
    this.db.run('PRAGMA foreign_keys = ON');
  }
  async consultar(sql: string, params: ValorSQL[] = []): Promise<FilaSQL[]> {
    const sentencia = this.db.prepare(sql);
    try {
      sentencia.bind(params);
      const filas: FilaSQL[] = [];
      while (sentencia.step()) filas.push(sentencia.getAsObject() as FilaSQL);
      return filas;
    } finally { sentencia.free(); }
  }
  async lote(sentencias: SentenciaSQL[]): Promise<void> {
    const anterior = this.db.export();
    // export() reinicia pragmas de la conexión de sql.js.
    this.db.run('PRAGMA foreign_keys = ON');
    try {
      this.db.run('BEGIN IMMEDIATE');
      for (const s of sentencias) this.db.run(s.sql, s.params ?? []);
      this.db.run('COMMIT');
      await this.storage.guardar(CLAVE_BASE_WEB, Array.from(this.db.export()));
      this.db.run('PRAGMA foreign_keys = ON');
    } catch (error) {
      this.db.close();
      this.db = new this.SQL.Database(anterior);
      this.db.run('PRAGMA foreign_keys = ON');
      throw error;
    }
  }
  async cerrar(): Promise<void> { this.db?.close(); }
}
