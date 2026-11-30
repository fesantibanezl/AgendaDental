import { TestBed } from '@angular/core/testing';
import { SesionService } from './acceso/sesion.service';

import { AppComponent } from './app.component';
import { AppModule } from './app.module';

describe('AppComponent', () => {

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppModule],
      providers: [{provide: SesionService, useValue: {estado: () => 'preparando', inicializar: async () => undefined}}],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

});
