import { Component, computed, inject, signal } from '@angular/core';
import { antiguedadEnClinica } from '../agenda/catalogo';
import { CatalogoService } from '../agenda/catalogo.service';
import { SesionService } from '../acceso/sesion.service';
import { ActivatedRoute, Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

const normalizarBusqueda = (valor: string): string => valor.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('es-CL').trim().replace(/\s+/g, ' ');

@Component({
  selector: 'app-profesionales',
  templateUrl: './profesionales.page.html',
  styleUrls: ['./profesionales.page.scss'],
  standalone: false,
})
export class ProfesionalesPage {
  private readonly catalogo = inject(CatalogoService);
  private readonly ruta = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly esGestion = inject(SesionService).esGestion;
  get prestaciones() { return this.catalogo.prestaciones(); }
  readonly filtro = signal('');
  readonly busqueda = signal('');
  readonly seleccionado = signal<string | null>(null);
  readonly fichaSeleccionada = computed(() => this.catalogo.profesionales().find(persona => persona.id === this.seleccionado()) ?? null);
  readonly antiguedad = antiguedadEnClinica;
  constructor() {
    this.ruta.queryParamMap.pipe(takeUntilDestroyed()).subscribe(parametros => {
      this.seleccionado.set(parametros.get('profesional'));
    });
  }
  abrirFicha(id: string): void {
    void this.router.navigate([], { relativeTo: this.ruta, queryParams: { profesional: id } });
  }
  readonly profesionales = computed(() => this.catalogo.profesionales()
    .filter(persona => !this.filtro() || persona.prestaciones.some(id => id === this.filtro()))
    .filter(persona => normalizarBusqueda(`${persona.nombre} ${persona.especialidad}`).includes(normalizarBusqueda(this.busqueda())))
    .map(persona => ({
      ...persona,
      prestaciones: this.prestaciones.filter(prestacion =>
        persona.prestaciones.some(id => id === prestacion.id) &&
        (!this.filtro() || prestacion.id === this.filtro())),
    })));
}
