// src/app/app.routes.ts
import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', loadComponent: () => import('./components/inicio/inicio.component').then(m => m.InicioComponent) },
  { path: 'agregar', loadComponent: () => import('./components/agregar/agregar.component').then(m => m.AgregarComponent) },
  { path: 'historial', loadComponent: () => import('./components/historial/historial.component').then(m => m.HistorialComponent) },
  { path: 'estadisticas', loadComponent: () => import('./components/estadisticas/estadisticas.component').then(m => m.EstadisticasComponent) }
];