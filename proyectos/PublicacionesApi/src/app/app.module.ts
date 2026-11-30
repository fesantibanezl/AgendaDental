import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { HttpClientModule } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular/lazy';
import { AppComponent } from './app.component';
import { PublicacionesPage } from './publicaciones.page';
@NgModule({
  declarations: [AppComponent, PublicacionesPage],
  imports: [BrowserModule, HttpClientModule, FormsModule, IonicModule.forRoot()],
  bootstrap: [AppComponent],
})
export class AppModule {}
