import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { AuthStore } from '../../../core/auth/auth.store';
import { apiErrorMessage } from '../../../core/http/api-error';
import { Button } from '../../../shared/ui/button/button';
import { Icon } from '../../../shared/ui/icon/icon';
import { Modal } from '../../../shared/ui/modal/modal';
import {
  ModerationHttp,
  REPORT_REASONS,
  type ReportReason,
  type ReportTarget,
} from '../data-access/moderation.http';

/** Menú "Denunciar o bloquear" de una experiencia (comentario / foto / autor). */
@Component({
  selector: 'app-submission-actions',
  imports: [Button, Icon, Modal, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      type="button"
      class="-mr-3 grid size-11 flex-none place-items-center rounded-full text-ink-2 transition-colors hover:bg-surface-variant"
      [attr.aria-label]="'Opciones del comentario de ' + authorName() + ': denunciar o bloquear'"
      (click)="open.set(true)"
    >
      <app-icon name="more_horiz" [size]="20" />
    </button>

    <app-modal [open]="open()" title="Denunciar o bloquear" (dismiss)="close()">
      @if (!auth.isAuthenticated() || auth.isDemo()) {
        <p class="text-[14px] text-ink-2">
          Para denunciar o bloquear necesitas
          <a routerLink="/auth" class="font-medium text-primary underline">iniciar sesión</a>.
        </p>
      } @else if (done()) {
        <p class="text-[14px] text-ink" role="status">{{ done() }}</p>
        <div class="mt-4"><app-button (click)="close()">Cerrar</app-button></div>
      } @else {
        <form class="flex flex-col gap-4" (submit)="send($event)">
          <fieldset class="flex flex-col gap-1">
            <legend class="text-[13px] font-semibold text-ink">¿Qué quieres denunciar?</legend>
            <label class="flex min-h-11 items-center gap-3 text-[14px] text-ink">
              <input
                type="radio"
                name="target"
                class="size-5"
                [checked]="target() === 'comment'"
                (change)="target.set('comment')"
                [disabled]="!hasComment()"
              />
              El comentario
            </label>
            @for (id of photoIds(); track id; let i = $index) {
              <label class="flex min-h-11 items-center gap-3 text-[14px] text-ink">
                <input
                  type="radio"
                  name="target"
                  class="size-5"
                  [checked]="target() === 'photo' && photoId() === id"
                  (change)="selectPhoto(id)"
                />
                Foto {{ i + 1 }}
              </label>
            }
          </fieldset>
          <label class="flex flex-col text-[13px] font-semibold text-ink">
            Motivo
            <select
              class="mt-1 min-h-11 rounded-xl border border-line bg-surface px-3 text-[14px] font-normal"
              (change)="reason.set($any($event.target).value)"
            >
              @for (r of reasons; track r.value) {
                <option [value]="r.value" [selected]="reason() === r.value">{{ r.label }}</option>
              }
            </select>
          </label>
          <label class="flex flex-col text-[13px] font-semibold text-ink">
            Detalles (opcional)
            <textarea
              class="mt-1 min-h-20 rounded-xl border border-line bg-surface p-3 text-[14px] font-normal"
              maxlength="500"
              (input)="details.set($any($event.target).value)"
            ></textarea>
          </label>
          @if (error()) {
            <p class="rounded-xl bg-error/10 px-4 py-2 text-[12px] text-error" role="alert">
              {{ error() }}
            </p>
          }
          <app-button type="submit" [loading]="busy()" loadingLabel="Enviando"
            >Enviar denuncia</app-button
          >
        </form>
        <hr class="my-5 border-line" />
        <p class="text-[13px] text-ink-2">
          Si no quieres volver a ver contenido de esta persona, puedes bloquearla. Puedes
          desbloquearla cuando quieras.
        </p>
        <div class="mt-3">
          <app-button
            variant="outlined"
            [loading]="blocking()"
            loadingLabel="Bloqueando"
            (click)="block()"
          >
            Bloquear a este usuario
          </app-button>
        </div>
      }
    </app-modal>
  `,
})
export class SubmissionActions {
  protected readonly auth = inject(AuthStore);
  private readonly http = inject(ModerationHttp);

  readonly submissionId = input.required<number>();
  readonly authorName = input('Anónimo');
  readonly hasComment = input(false);
  readonly photoIds = input<readonly number[]>([]);
  readonly changed = output<void>();

  protected readonly reasons = REPORT_REASONS;
  protected readonly open = signal(false);
  protected readonly busy = signal(false);
  protected readonly blocking = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly done = signal<string | null>(null);
  protected readonly target = signal<ReportTarget>('comment');
  protected readonly photoId = signal<number | null>(null);
  protected readonly reason = signal<ReportReason>('inapropiado');
  protected readonly details = signal('');

  protected selectPhoto(id: number): void {
    this.target.set('photo');
    this.photoId.set(id);
  }

  protected close(): void {
    this.open.set(false);
    this.error.set(null);
    this.done.set(null);
  }

  protected async send(event: Event): Promise<void> {
    event.preventDefault();
    const type = this.hasComment() || this.target() === 'photo' ? this.target() : 'photo';
    const id = type === 'photo' ? (this.photoId() ?? this.photoIds()[0]) : this.submissionId();
    if (id === undefined) {
      return;
    }
    this.busy.set(true);
    this.error.set(null);
    try {
      await this.http.report(type, id, this.reason(), this.details());
      this.done.set('Gracias. Hemos recibido tu denuncia y la revisará el equipo de moderación.');
    } catch (err) {
      this.error.set(apiErrorMessage(err, 'No se pudo enviar la denuncia.'));
    } finally {
      this.busy.set(false);
    }
  }

  protected async block(): Promise<void> {
    this.blocking.set(true);
    this.error.set(null);
    try {
      await this.http.blockAuthorOf(this.submissionId());
      this.done.set('Usuario bloqueado. Ya no verás su contenido.');
      this.changed.emit();
    } catch (err) {
      this.error.set(apiErrorMessage(err, 'No se pudo bloquear al usuario.'));
    } finally {
      this.blocking.set(false);
    }
  }
}
