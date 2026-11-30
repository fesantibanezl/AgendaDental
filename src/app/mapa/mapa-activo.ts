export type ModoMapa = 'demo' | 'nativo';
export interface Coordenada { lat: number; lng: number; }
export interface OpcionesMapa { id: string; element: HTMLElement; apiKey: string; config: { center: Coordenada; zoom: number }; }
export interface MapaActivo {
  addMarker(opciones: { coordinate: Coordenada; title?: string }): Promise<string>;
  removeMarker(id: string): Promise<void>;
  setCamera(opciones: { coordinate: Coordenada; zoom?: number }): Promise<void>;
  destroy(): Promise<void>;
}
