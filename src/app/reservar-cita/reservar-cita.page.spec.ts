import { TestBed } from '@angular/core/testing';
import { CatalogoService } from '../agenda/catalogo.service';
import { CitasService } from '../agenda/citas.service';
import { RouterModule } from '@angular/router';
import { ReservarCitaPageModule } from './reservar-cita.module';
import { ReservarCitaPage } from './reservar-cita.page';

describe('ReservarCitaPage', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ReservarCitaPageModule, RouterModule.forRoot([])],
      providers: [
        {provide: CatalogoService, useValue: {profesionales: () => [], prestaciones: () => []}},
        {provide: CitasService, useValue: {}},
      ],
    }).compileComponents();
  });

  it('should create', () => {
    const fixture = TestBed.createComponent(ReservarCitaPage);
    fixture.detectChanges();
    expect(fixture.componentInstance).toBeTruthy();
  });
});
