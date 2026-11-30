import { InjectionToken, inject } from '@angular/core';
import { Platform } from '@ionic/angular/lazy';
import { Capacitor } from '@capacitor/core';
import { SQLite, SQLiteObject } from '@awesome-cordova-plugins/sqlite/ngx';
import { MotorSQL, MotorWeb } from './motor-sql';
import { StorageService } from './storage.service';

export const ABRIR_CONEXION = new InjectionToken<() => Promise<SQLiteObject | MotorSQL>>('ABRIR_CONEXION', {
  providedIn: 'root', factory: () => {
    const plataforma = inject(Platform);
    const sqlite = inject(SQLite);
    const storage = inject(StorageService);
    return async () => {
      await plataforma.ready();
      if (Capacitor.isNativePlatform()) return sqlite.create({ name: 'agendadental.db', location: 'default' });
      const { default: initSqlJs } = await import('sql.js');
      const SQL = await initSqlJs({ locateFile: () => new URL('assets/sqlite/sql-wasm.wasm', document.baseURI).href });
      const motor = new MotorWeb(SQL, storage);
      await motor.abrir();
      return motor;
    };
  },
});
