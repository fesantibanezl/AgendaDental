import { TestBed } from '@angular/core/testing';
import { SesionService } from './acceso/sesion.service';
import { FotoPerfilService } from './components/foto-perfil/foto-perfil.service';

import { AppComponent } from './app.component';
import { AppModule } from './app.module';

describe('AppComponent', () => {

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppModule],
      providers: [{provide: SesionService, useValue: {estado: () => 'preparando', inicializar: async () => undefined}},
        {provide: FotoPerfilService, useValue: {}}],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

});
