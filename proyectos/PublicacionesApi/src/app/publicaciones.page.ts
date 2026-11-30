import { Component, OnInit, inject, signal } from '@angular/core';
import { NgForm } from '@angular/forms';
import { AlertController } from '@ionic/angular/lazy';
import { firstValueFrom } from 'rxjs';
import { Publicaciones, Publicacion, DatosPublicacion } from './publicaciones';

@Component({ selector: 'app-publicaciones', templateUrl: './publicaciones.page.html', standalone: false })
export class PublicacionesPage implements OnInit {
  private readonly api = inject(Publicaciones);
  private readonly alertas = inject(AlertController);
  readonly lista = signal<Publicacion[]>([]);
  readonly ocupado = signal(false);
  readonly error = signal('');
  readonly mensaje = signal('');
  readonly respuesta = signal<Publicacion | null>(null);
  readonly seleccionado = signal<number | null>(null);
  consultaId: number | null = null;
  borrador: DatosPublicacion = this.vacio();
  ngOnInit(): void { void this.cargar(); }
  async cargar(): Promise<void> {
    if (this.ocupado()) return;
    this.iniciar();
    try { this.lista.set(await firstValueFrom(this.api.listar())); }
    catch (error) { this.informar(error); }
    finally { this.ocupado.set(false); }
  }
  async consultar(id: number | null, formulario: NgForm): Promise<void> {
    if (this.ocupado()) return;
    if (!Number.isInteger(id) || (id ?? 0) < 1) { this.error.set('Indica un ID entero mayor que cero.'); return; }
    this.iniciar();
    try {
      const post = await firstValueFrom(this.api.obtener(id!));
      this.seleccionado.set(post.id);
      this.borrador = { title: post.title, body: post.body, userId: post.userId };
      formulario.resetForm(this.borrador);
    } catch (error) { this.informar(error); }
    finally { this.ocupado.set(false); }
  }
  async guardar(formulario: NgForm, parcial = false): Promise<void> {
    if (this.ocupado()) return;
    this.error.set(''); this.mensaje.set(''); formulario.form.markAllAsTouched();
    const datos = { title: this.borrador.title.trim(), body: this.borrador.body.trim(), userId: Number(this.borrador.userId) };
    if (formulario.invalid || !datos.title || !datos.body || !Number.isInteger(datos.userId) || datos.userId < 1) {
      this.error.set('Completa título y contenido e indica un ID de autor entero mayor que cero.'); return;
    }
    const id = this.seleccionado();
    if (parcial && id === null) { this.error.set('Consulta una publicación existente antes de actualizar su título.'); return; }
    this.iniciar();
    try {
      const solicitud = id === null ? this.api.crear(datos) : parcial ? this.api.actualizarTitulo(id, datos.title) : this.api.modificar(id, datos);
      this.respuesta.set(await firstValueFrom(solicitud));
      this.mensaje.set('JSONPlaceholder respondió correctamente. La escritura es simulada y no modifica los datos del servidor.');
      // No se mezcla el ID simulado de creación con los registros existentes del servidor.
    } catch (error) { this.informar(error); }
    finally { this.ocupado.set(false); }
  }
  async eliminar(post: Publicacion): Promise<void> {
    if (this.ocupado()) return;
    this.iniciar();
    try {
      const alerta = await this.alertas.create({ header: 'Simular eliminación', message: 'JSONPlaceholder responderá a la solicitud sin eliminar el registro del servidor.',
        buttons: [{ text: 'Cancelar', role: 'cancel' }, { text: 'Eliminar', role: 'destructive' }] });
      await alerta.present();
      if ((await alerta.onDidDismiss()).role !== 'destructive') return;
      await firstValueFrom(this.api.eliminar(post.id));
      this.mensaje.set('Eliminación simulada completada. El registro sigue disponible en el servidor.');
    } catch (error) { this.informar(error); }
    finally { this.ocupado.set(false); }
  }
  nuevo(formulario: NgForm): void {
    if (this.ocupado()) return;
    this.seleccionado.set(null); this.borrador = this.vacio();
    formulario.resetForm(this.borrador); this.error.set(''); this.mensaje.set(''); this.respuesta.set(null);
  }
  private vacio(): DatosPublicacion { return { title: '', body: '', userId: 1 }; }
  private iniciar(): void { this.ocupado.set(true); this.error.set(''); this.mensaje.set(''); this.respuesta.set(null); }
  private informar(error: unknown): void { this.error.set(error instanceof Error ? error.message : 'No se pudo completar la operación.'); }
}
