import { Injectable, computed, inject } from '@angular/core';
import { DBTask } from '../persistencia/dbtask.service';

@Injectable({ providedIn: 'root' })
export class CatalogoService {
  private readonly db = inject(DBTask);
  readonly profesionales = computed(() => this.db.datos().profesionales);
  readonly prestaciones = computed(() => this.db.datos().prestaciones);
}
