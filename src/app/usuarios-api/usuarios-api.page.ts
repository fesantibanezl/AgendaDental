import { Component, inject, signal } from '@angular/core';
import { NgForm } from '@angular/forms';
import { AlertController } from '@ionic/angular/lazy';
import { firstValueFrom } from 'rxjs';
import { Api, DatosUsuarioApi, UsuarioApi } from '../api/api';
import { errorNombre } from '../acceso/datos-personales';

@Component({ selector: 'app-usuarios-api', templateUrl: './usuarios-api.page.html', styleUrls: ['./usuarios-api.page.scss'], standalone: false })
export class UsuariosApiPage {
  private readonly api = inject(Api);
  private readonly alertas = inject(AlertController);
  readonly usuarios = signal<UsuarioApi[]>([]);
  readonly ocupado = signal(false);
  readonly error = signal('');
  readonly mensaje = signal('');
  readonly seleccionado = signal<number | null>(null);
  borrador: DatosUsuarioApi = this.vacio();

  ionViewWillEnter(): Promise<void> { return this.cargar(); }
  async cargar(): Promise<void> {
    if (this.ocupado()) return;
    this.ocupado.set(true); this.error.set(''); this.mensaje.set('');
    try { this.usuarios.set(await firstValueFrom(this.api.listar())); }
    catch (error) { this.informar(error); }
    finally { this.ocupado.set(false); }
  }
  async editar(id: number, formulario: NgForm): Promise<void> {
    if (this.ocupado()) return;
    this.ocupado.set(true); this.error.set(''); this.mensaje.set('');
    try {
      const usuario = await firstValueFrom(this.api.obtener(id));
      this.seleccionado.set(usuario.id);
      const { nombre, apellido, correo } = usuario;
      this.borrador = { nombre, apellido, correo };
      formulario.resetForm(this.borrador);
    } catch (error) { this.informar(error); }
    finally { this.ocupado.set(false); }
  }
  async guardar(formulario: NgForm): Promise<void> {
    if (this.ocupado()) return;
    this.error.set(''); this.mensaje.set(''); formulario.form.markAllAsTouched();
    const datos = {
      nombre: this.borrador.nombre.trim().replace(/\s+/g, ' '),
      apellido: this.borrador.apellido.trim().replace(/\s+/g, ' '),
      correo: this.borrador.correo.trim().toLowerCase(),
    };
    const problema = errorNombre(datos.nombre) || errorNombre(datos.apellido);
    if (problema || formulario.invalid) { this.error.set(problema || 'Completa los campos con un correo válido.'); return; }
    if (this.usuarios().some(usuario => usuario.id !== this.seleccionado() && usuario.correo.toLowerCase() === datos.correo)) {
      this.error.set('Ya existe un usuario de demostración con ese correo.'); return;
    }
    this.ocupado.set(true);
    try {
      const id = this.seleccionado();
      const guardado = await firstValueFrom(id === null ? this.api.crear(datos) : this.api.modificar(id, datos));
      this.usuarios.update(lista => id === null ? [...lista, guardado] : lista.map(usuario => usuario.id === id ? guardado : usuario));
      this.cancelar(formulario);
      this.mensaje.set(id === null ? 'Usuario creado.' : 'Cambios guardados.');
    } catch (error) { this.informar(error); }
    finally { this.ocupado.set(false); }
  }
  async eliminar(usuario: UsuarioApi, formulario: NgForm): Promise<void> {
    if (this.ocupado()) return;
    this.ocupado.set(true);
    try {
      const alerta = await this.alertas.create({
        header: 'Eliminar usuario de demostración', message: 'Esta acción eliminará el registro seleccionado.',
        buttons: [{ text: 'Conservar', role: 'cancel' }, { text: 'Eliminar', role: 'destructive' }],
      });
      await alerta.present();
      if ((await alerta.onDidDismiss()).role !== 'destructive') return;
      this.error.set(''); this.mensaje.set('');
      await firstValueFrom(this.api.eliminar(usuario.id));
      this.usuarios.update(lista => lista.filter(actual => actual.id !== usuario.id));
      if (this.seleccionado() === usuario.id) this.cancelar(formulario);
      this.mensaje.set('Usuario eliminado.');
    } catch (error) { this.informar(error); }
    finally { this.ocupado.set(false); }
  }
  cancelar(formulario: NgForm): void {
    this.seleccionado.set(null); this.borrador = this.vacio(); formulario.resetForm(this.borrador);
    this.error.set(''); this.mensaje.set('');
  }
  private vacio(): DatosUsuarioApi { return { nombre: '', apellido: '', correo: '' }; }
  private informar(error: unknown): void { this.error.set(error instanceof Error ? error.message : 'No se pudo completar la operación.'); }
}
