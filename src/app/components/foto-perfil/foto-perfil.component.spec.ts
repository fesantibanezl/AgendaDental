import { TestBed } from '@angular/core/testing';
import { ComponentsModule } from '../components.module';
import { FotoPerfilComponent } from './foto-perfil.component';
import { FotoPerfilService } from './foto-perfil.service';
import { vi } from 'vitest';
describe('foto en Mi perfil', () => {
  it('muestra la imagen y ofrece tomar una foto', async () => {
    const tomar = vi.fn();
    await TestBed.configureTestingModule({ imports: [ComponentsModule], providers: [{
      provide: FotoPerfilService, useValue: { foto: () => 'data:image/jpeg;base64,YWJj', ocupado: () => false, error: () => '', mensaje: () => '', tomar },
    }] }).compileComponents();
    const fixture = TestBed.createComponent(FotoPerfilComponent); fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('img').getAttribute('alt')).toBe('Tu foto de perfil');
    fixture.nativeElement.querySelector('ion-button').click();
    expect(tomar).toHaveBeenCalledOnce();
  });
});
