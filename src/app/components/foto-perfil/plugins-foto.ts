import { InjectionToken } from '@angular/core';
import { Camera } from '@capacitor/camera';
import { App } from '@capacitor/app';
export const CAMARA = new InjectionToken<typeof Camera>('CAMARA', { providedIn: 'root', factory: () => Camera });
export const EVENTOS_APP = new InjectionToken<typeof App>('EVENTOS_APP', { providedIn: 'root', factory: () => App });
