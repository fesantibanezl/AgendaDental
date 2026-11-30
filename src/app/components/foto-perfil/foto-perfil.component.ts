import { Component, inject } from '@angular/core';
import { FotoPerfilService } from './foto-perfil.service';
@Component({ selector: 'app-foto-perfil', templateUrl: './foto-perfil.component.html', styleUrls: ['./foto-perfil.component.scss'], standalone: false })
export class FotoPerfilComponent { readonly fotos = inject(FotoPerfilService); }
