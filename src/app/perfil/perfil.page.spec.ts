import { SesionService } from '../acceso/sesion.service';
import { TestBed } from '@angular/core/testing';
import { RouterModule } from '@angular/router';
import { PerfilPageModule } from './perfil.module';
import { PerfilPage } from './perfil.page';
import { PerfilApiService } from '../api/perfil-api.service';
import { FotoPerfilService } from '../components/foto-perfil/foto-perfil.service';

describe('PerfilPage', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PerfilPageModule, RouterModule.forRoot([])],
      providers: [{provide: SesionService, useValue: {perfil: () => null}},
        {provide: FotoPerfilService, useValue: {foto: () => null, ocupado: () => false, error: () => '', mensaje: () => ''}},
        {provide: PerfilApiService, useValue: {consultar: async () => false}}],
    }).compileComponents();
  });

  it('should create', () => {
    const fixture = TestBed.createComponent(PerfilPage);
    fixture.detectChanges();
    expect(fixture.componentInstance).toBeTruthy();
  });
});
