import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', loadComponent: () => import('./pages/home.component').then(m => m.HomeComponent), title: 'Wayline · Stays you can count on' },
  { path: 'stays', loadComponent: () => import('./pages/stays.component').then(m => m.StaysComponent), title: 'Stays · Wayline' },
  { path: 'stays/:id', loadComponent: () => import('./pages/stay-detail.component').then(m => m.StayDetailComponent), title: 'Your stay · Wayline' },
  { path: 'confirmation', loadComponent: () => import('./pages/confirmation.component').then(m => m.ConfirmationComponent), title: 'Booking confirmed · Wayline' },
  { path: 'manage', loadComponent: () => import('./pages/manage.component').then(m => m.ManageComponent), title: 'Manage booking · Wayline' },
  { path: '**', redirectTo: '' }
];
