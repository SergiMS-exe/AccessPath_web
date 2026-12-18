import { Routes } from '@angular/router';

import { authGuard, guestGuard } from './core/auth/auth.guard';
import { Shell } from './core/layout/shell/shell';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'AccessPath · La accesibilidad de cada sitio, contada por quienes la viven',
    loadComponent: () =>
      import('./features/landing/pages/landing/landing.page').then((m) => m.LandingPage),
  },
  {
    path: 'auth',
    title: 'Entrar · AccessPath',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/pages/auth/auth.page').then((m) => m.AuthPage),
  },
  {
    path: '',
    component: Shell,
    children: [
      {
        path: 'mapa',
        title: 'Mapa · AccessPath',
        data: { title: 'Mapa', fullBleed: true },
        loadComponent: () =>
          import('./features/explore/pages/explore/explore.page').then((m) => m.ExplorePage),
      },
      {
        path: 'inicio',
        title: 'Inicio · AccessPath',
        data: { title: 'Inicio' },
        loadComponent: () => import('./features/home/pages/home/home.page').then((m) => m.HomePage),
      },
      {
        path: 'guardados',
        title: 'Sitios guardados · AccessPath',
        data: { title: 'Sitios guardados' },
        canActivate: [authGuard],
        loadComponent: () =>
          import('./features/saved/pages/saved/saved.page').then((m) => m.SavedPage),
      },
      {
        path: 'mis-valoraciones',
        title: 'Mis valoraciones · AccessPath',
        data: { title: 'Mis valoraciones' },
        canActivate: [authGuard],
        loadComponent: () =>
          import('./features/reviews/pages/reviews/reviews.page').then((m) => m.ReviewsPage),
      },
      {
        path: 'lugares/:id',
        title: 'Lugar · AccessPath',
        data: { title: 'Detalle del lugar' },
        loadComponent: () =>
          import('./features/places/pages/detail/detail.page').then((m) => m.PlaceDetailPage),
      },
      {
        path: 'lugares/:id/valorar',
        title: 'Valorar · AccessPath',
        data: { title: 'Valorar accesibilidad' },
        canActivate: [authGuard],
        loadComponent: () =>
          import('./features/places/pages/contribute/contribute.page').then(
            (m) => m.ContributePage,
          ),
      },
      {
        path: 'perfil',
        title: 'Perfil de accesibilidad · AccessPath',
        data: { title: 'Perfil de accesibilidad' },
        canActivate: [authGuard],
        loadComponent: () =>
          import('./features/profile/pages/profile/profile.page').then((m) => m.ProfilePage),
      },
      {
        path: 'ajustes',
        title: 'Configuración · AccessPath',
        data: { title: 'Configuración' },
        loadComponent: () =>
          import('./features/settings/pages/settings/settings.page').then((m) => m.SettingsPage),
      },
      { path: '**', redirectTo: '' },
    ],
  },
];
