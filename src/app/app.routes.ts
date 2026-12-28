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
    path: 'legal/:slug',
    title: 'Información legal · AccessPath',
    loadComponent: () => import('./features/legal/pages/legal/legal.page').then((m) => m.LegalPage),
  },
  {
    path: 'legal',
    pathMatch: 'full',
    redirectTo: 'legal/privacidad',
  },
  {
    path: 'eliminar-cuenta',
    title: 'Eliminar tu cuenta y tus datos · AccessPath',
    loadComponent: () =>
      import('./features/legal/pages/delete-info/delete-info.page').then((m) => m.DeleteInfoPage),
  },
  {
    path: 'recuperar-contrasena',
    title: 'Recuperar contraseña · AccessPath',
    loadComponent: () =>
      import('./features/auth/pages/forgot-password/forgot-password.page').then(
        (m) => m.ForgotPasswordPage,
      ),
  },
  {
    path: 'restablecer-contrasena',
    title: 'Nueva contraseña · AccessPath',
    loadComponent: () =>
      import('./features/auth/pages/reset-password/reset-password.page').then(
        (m) => m.ResetPasswordPage,
      ),
  },
  {
    path: 'verificar-email',
    title: 'Confirmar correo · AccessPath',
    loadComponent: () =>
      import('./features/auth/pages/verify-email/verify-email.page').then((m) => m.VerifyEmailPage),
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
        path: 'lista',
        title: 'Lugares · AccessPath',
        data: { title: 'Lugares' },
        loadComponent: () =>
          import('./features/explore/pages/list/list.page').then((m) => m.PlacesListPage),
      },
      { path: 'explorar', redirectTo: 'lista' },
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
        path: 'lugares/:idSlug',
        title: 'Lugar · AccessPath',
        data: { title: 'Detalle del lugar' },
        loadComponent: () =>
          import('./features/places/pages/detail/detail.page').then((m) => m.PlaceDetailPage),
      },
      {
        path: 'lugares/:id/experiencia',
        title: 'Contar mi experiencia · AccessPath',
        data: { title: 'Contar mi experiencia' },
        canActivate: [authGuard],
        loadComponent: () =>
          import('./features/places/pages/experience/experience.page').then(
            (m) => m.ExperiencePage,
          ),
      },
      // Rutas antiguas (?seccion=comentario|foto): ahora todo es un solo flujo.
      { path: 'lugares/:id/valorar', redirectTo: 'lugares/:id/experiencia' },
      {
        path: 'perfil',
        title: 'Perfil de accesibilidad · AccessPath',
        data: { title: 'Perfil de accesibilidad' },
        canActivate: [authGuard],
        loadComponent: () =>
          import('./features/profile/pages/profile/profile.page').then((m) => m.ProfilePage),
      },
      {
        path: 'perfil/prioridades',
        title: 'Mis prioridades · AccessPath',
        data: { title: 'Mis prioridades' },
        canActivate: [authGuard],
        loadComponent: () =>
          import('./features/profile/pages/priorities/priorities.page').then(
            (m) => m.PrioritiesPage,
          ),
      },
      {
        path: 'ajustes',
        title: 'Configuración · AccessPath',
        data: { title: 'Configuración' },
        loadComponent: () =>
          import('./features/settings/pages/settings/settings.page').then((m) => m.SettingsPage),
      },
      {
        path: 'ajustes/seguridad',
        title: 'Seguridad de la cuenta · AccessPath',
        data: { title: 'Seguridad de la cuenta' },
        canActivate: [authGuard],
        loadComponent: () =>
          import('./features/settings/pages/security/security.page').then((m) => m.SecurityPage),
      },
      {
        path: 'ajustes/eliminar-cuenta',
        title: 'Eliminar mi cuenta · AccessPath',
        data: { title: 'Eliminar mi cuenta' },
        canActivate: [authGuard],
        loadComponent: () =>
          import('./features/settings/pages/delete-account/delete-account.page').then(
            (m) => m.DeleteAccountPage,
          ),
      },
      {
        path: 'moderacion',
        title: 'Moderación · AccessPath',
        data: { title: 'Moderación', noindex: true },
        canActivate: [authGuard],
        loadComponent: () =>
          import('./features/moderation/pages/moderation/moderation.page').then(
            (m) => m.ModerationPage,
          ),
      },
      {
        path: '**',
        title: 'Página no encontrada · AccessPath',
        data: { title: 'No encontrado' },
        loadComponent: () =>
          import('./features/not-found/not-found.page').then((m) => m.NotFoundPage),
      },
    ],
  },
];
