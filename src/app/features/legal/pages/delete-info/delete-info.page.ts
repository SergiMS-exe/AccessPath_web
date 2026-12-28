import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { SeoService } from '../../../../core/seo/seo.service';
import { LegalNav } from '../../../../shared/ui/legal-nav/legal-nav';
import { Logo } from '../../../../shared/ui/logo/logo';

/**
 * Página pública que explica cómo pedir el borrado de la cuenta y los datos.
 * La exige Google Play: debe ser accesible sin iniciar sesión.
 */
@Component({
  selector: 'app-delete-info-page',
  imports: [RouterLink, Logo, LegalNav],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main id="contenido" class="mx-auto min-h-dvh w-full max-w-3xl px-5 py-10">
      <a
        routerLink="/"
        class="inline-flex min-h-11 items-center"
        aria-label="AccessPath, ir al inicio"
      >
        <app-logo [markSize]="24" [wordSize]="18" />
      </a>
      <h1 class="mt-6 text-[28px] font-semibold tracking-tight text-ink">
        Cómo eliminar tu cuenta y tus datos
      </h1>
      <p class="mt-1 text-[14px] text-ink-2">
        Aplicable a la web y a la app AccessPath para Android e iOS.
      </p>

      <section class="mt-8" aria-labelledby="como">
        <h2 id="como" class="text-[18px] font-semibold text-ink">
          Desde la aplicación (recomendado)
        </h2>
        <ol class="mt-2 list-decimal space-y-1 pl-6 text-[15px] leading-relaxed text-ink-2">
          <li>Inicia sesión.</li>
          <li>Ve a <strong>Configuración → Eliminar mi cuenta</strong>.</li>
          <li>Confirma con tu contraseña.</li>
        </ol>
        <p class="mt-3 text-[15px] leading-relaxed text-ink-2">
          El borrado es inmediato e irreversible. Antes puedes descargar tus datos en
          <strong>Configuración → Descargar mis datos</strong>.
        </p>
      </section>

      <section class="mt-8" aria-labelledby="sin-acceso">
        <h2 id="sin-acceso" class="text-[18px] font-semibold text-ink">
          Si no puedes acceder a la cuenta
        </h2>
        <p class="mt-2 text-[15px] leading-relaxed text-ink-2">
          Primero prueba a recuperar la contraseña desde la pantalla de acceso. Si no es posible,
          escribe a [PENDIENTE: correo de contacto para solicitudes de borrado] desde el correo de
          la cuenta e indica «Solicitud de borrado». Responderemos en el plazo legal de un mes.
        </p>
      </section>

      <section class="mt-8" aria-labelledby="que">
        <h2 id="que" class="text-[18px] font-semibold text-ink">
          Qué se elimina y qué se conserva
        </h2>
        <ul class="mt-2 list-disc space-y-1 pl-6 text-[15px] leading-relaxed text-ink-2">
          <li>
            <strong>Se elimina:</strong> correo, contraseña, perfil de accesibilidad y
            consentimientos, sesiones, sitios guardados y colecciones, comentarios y fotos
            (incluidos los ficheros), denuncias y bloqueos.
          </li>
          <li>
            <strong>Se conserva sin vínculo contigo:</strong> tus respuestas sobre la accesibilidad
            de lugares, ya anonimizadas, porque son datos factuales que usan otras personas.
          </li>
          <li>
            <strong>Registros técnicos:</strong> se eliminan según el plazo indicado en la política
            de privacidad.
          </li>
        </ul>
      </section>

      <p
        class="mt-6 rounded-xl border border-line bg-surface-variant px-4 py-3 text-[13px] text-ink"
        role="note"
      >
        <strong>Borrador pendiente de revisión legal.</strong>
      </p>
      <div class="mt-12 border-t border-line pt-6"><app-legal-nav /></div>
    </main>
  `,
})
export class DeleteInfoPage {
  constructor() {
    inject(SeoService).set({
      title: 'Cómo eliminar tu cuenta y tus datos · AccessPath',
      description:
        'Pasos para eliminar tu cuenta de AccessPath y borrar tus datos, desde la aplicación o por correo.',
      path: '/eliminar-cuenta',
    });
  }
}
