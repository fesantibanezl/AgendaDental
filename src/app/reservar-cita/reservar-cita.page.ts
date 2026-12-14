import { ChangeDetectorRef, Component, DestroyRef, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { NavController } from '@ionic/angular/lazy';
import { CatalogoService } from '../agenda/catalogo.service';
import { CitasService } from '../agenda/citas.service';
import { claveFecha } from '../agenda/horarios';

@Component({
  selector: 'app-reservar-cita',
  templateUrl: './reservar-cita.page.html',
  styleUrls: ['./reservar-cita.page.scss'],
  standalone: false,
})
export class ReservarCitaPage {
  private readonly vista = inject(ChangeDetectorRef);
  private readonly destruccion = inject(DestroyRef);
  private readonly citas = inject(CitasService);
  private readonly nav = inject(NavController);
  private readonly ruta = inject(ActivatedRoute);
  private readonly catalogo = inject(CatalogoService);
  get prestaciones() { return this.catalogo.prestaciones(); }
  readonly error = signal('');
  readonly guardando = signal(false);
  readonly revision = '1.1.0 · revisión 8';

  prestacion = '';
  profesional = '';
  fecha: Date | null = null;
  hora = '';
  hoy = new Date();
  readonly horarios = signal<string[]>([]);
  readonly citaRepetida = signal(false);
  readonly cargandoHorarios = signal(false);
  readonly consultaFallida = signal(false);
  private consulta = 0;

  // Filtra el catálogo según la prestación elegida.
  get profesionales() {
    return this.catalogo.profesionales().filter(persona => persona.prestaciones.some(id => id === this.prestacion));
  }

  // Al entrar a la página, actualiza la fecha mínima y prepara una reserva nueva.
  ionViewWillEnter(): void {
    this.consulta++;
    this.hoy = new Date();
    this.prestacion = '';
    this.profesional = '';
    this.fecha = null;
    this.hora = '';
    this.horarios.set([]);
    this.citaRepetida.set(false);
    this.cargandoHorarios.set(false);
    this.consultaFallida.set(false);
    this.error.set('');
    // Conserva la selección del catálogo solo si es una combinación válida.
    const parametros = this.ruta.snapshot.queryParamMap;
    const prestacion = this.prestaciones.find(item => item.id === parametros.get('prestacion'));
    if (prestacion) {
      this.prestacion = prestacion.id;
      const profesional = this.catalogo.profesionales().find(item => item.id === parametros.get('profesional'));
      if (profesional?.prestaciones.includes(prestacion.id)) this.profesional = profesional.id;
    }
  }

  ionViewWillLeave(): void {
    this.consulta++;
    this.cargandoHorarios.set(false);
  }

  elegirPrestacion(id: string): void {
    this.prestacion = id;
    this.profesional = '';
    this.fecha = null;
    this.actualizarHorarios();
  }

  elegirProfesional(id: string): void {
    this.profesional = id;
    this.actualizarHorarios();
  }

  elegirFecha(fecha: Date | null): void {
    this.fecha = fecha;
    this.actualizarHorarios();
  }

  // Comprueba que el formulario esté completo y vuelve a Mis citas si la reserva se guarda.
  async reservar(): Promise<void> {
    if (this.guardando() || this.cargandoHorarios() || this.citaRepetida()) return;
    this.error.set('');
    if (!this.prestacion || !this.profesional || !this.fecha || !this.hora) {
      this.error.set('Selecciona la prestación, el profesional, la fecha y la hora.');
      return;
    }

    this.guardando.set(true);
    try {
      const resultado = await this.citas.reservar({
        prestacionId: this.prestacion,
        profesionalId: this.profesional,
        fecha: claveFecha(this.fecha),
        hora: this.hora,
      });
      if (resultado === 'confirmada') {
        await this.nav.navigateBack(['/mis-citas']);
      } else if (resultado === 'duplicada') {
        await this.actualizarHorarios();
      } else if (resultado === 'ocupada') {
        await this.actualizarHorarios();
        this.error.set('Ese horario ya no está disponible. Elige otra hora.');
      } else {
        this.error.set('Revisa los datos de la cita antes de reservar.');
      }
    } catch {
      this.error.set('No pudimos guardar la cita. Vuelve a intentarlo.');
    } finally {
      this.guardando.set(false);
    }
  }

  // Al cambiar la fecha o el profesional, borra la hora elegida y consulta la disponibilidad.
  private async actualizarHorarios(): Promise<void> {
    const consulta = ++this.consulta;
    this.hora = '';
    this.error.set('');
    this.horarios.set([]);
    this.citaRepetida.set(false);
    this.consultaFallida.set(false);
    this.cargandoHorarios.set(false);
    if (!this.fecha || !this.profesional) return;
    this.cargandoHorarios.set(true);
    try {
      const disponibilidad = await this.citas.disponibilidad(this.profesional, claveFecha(this.fecha));
      if (consulta !== this.consulta) return;
      this.horarios.set(disponibilidad.horarios);
      this.citaRepetida.set(disponibilidad.repetida);
    } catch {
      if (consulta === this.consulta) {
        this.consultaFallida.set(true);
        this.error.set('No pudimos consultar los horarios. Comprueba tu conexión y vuelve a elegir la fecha.');
      }
    } finally {
      if (consulta === this.consulta && !this.destruccion.destroyed) {
        this.cargandoHorarios.set(false);
        // Ionic puede suspender esta vista durante una transición. Las señales
        // conservan el estado, pero una vista suspendida requiere una comprobación
        // local para mostrar la respuesta sin depender del próximo clic.
        this.vista.detectChanges();
      }
    }
  }
}
