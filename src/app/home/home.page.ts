import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { NavController } from '@ionic/angular/lazy';
import { SesionService } from '../acceso/sesion.service';
import { CitasService } from '../agenda/citas.service';
import { claveFecha } from '../agenda/horarios';

@Component({
  selector: 'app-home',
  templateUrl: './home.page.html',
  styleUrls: ['./home.page.scss'],
  standalone: false,
})
export class HomePage {
  private readonly sesion = inject(SesionService);
  private readonly agenda = inject(CitasService);
  private readonly nav = inject(NavController);
  private readonly ahora = signal(new Date());
  private readonly router = inject(Router);
  readonly error = signal('');
  readonly cerrando = signal(false);

  verCitas(): void { void this.router.navigate(['/mis-citas']); }

  readonly perfil = this.sesion.perfil;
  readonly proximas = computed(() => {
    const ahora = this.ahora();
    const fecha = claveFecha(ahora);
    const hora = `${String(ahora.getHours()).padStart(2, '0')}:${String(ahora.getMinutes()).padStart(2, '0')}`;
    return this.agenda.misCitas().filter(cita => cita.estado === 'Confirmada' &&
      (cita.fecha > fecha || (cita.fecha === fecha && cita.hora > hora)));
  });
  readonly siguiente = computed(() => this.proximas()[0] ?? null);

  async ionViewWillEnter(): Promise<void> {
    this.ahora.set(new Date());
    try { await this.agenda.sincronizar(); }
    catch { this.error.set('No pudimos actualizar las citas. Vuelve a intentarlo.'); }
  }

  async cerrarSesion(): Promise<void> {
    if (this.cerrando()) return;
    this.cerrando.set(true);
    this.error.set('');
    try {
      await this.sesion.salir();
      await this.nav.navigateRoot(['/login'], { replaceUrl: true });
    } catch { this.error.set('No pudimos completar el cierre de sesión. Pulsa Cerrar sesión para reintentar.'); }
    finally { this.cerrando.set(false); }
  }
}
