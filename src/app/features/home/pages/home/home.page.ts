import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  untracked,
} from '@angular/core';
import { RouterLink } from '@angular/router';

import { AuthStore } from '../../../../core/auth/auth.store';
import { MobileHeader } from '../../../../core/layout/mobile-header/mobile-header';
import { SavedStore } from '../../../saved';
import { ReviewsStore } from '../../../reviews';
import { ProfileStore } from '../../../profile';
import { Icon } from '../../../../shared/ui/icon/icon';
import { dayMonth } from '../../../../shared/domain/format';
import {
  ACCESSIBILITY_STATE_META,
  FIT_RESULT_META,
  FitStore,
  FUNCTIONAL_NEEDS,
  PlacePin,
  fitLabelText,
  joinNames,
  type AccessibilityState,
  type Place,
} from '../../../places';

const NEED_PHRASES: Readonly<Record<string, string>> = {
  silla: 'silla de ruedas',
  movilidad_reducida: 'movilidad reducida',
  baja_vision: 'baja visión',
  ceguera: 'ceguera',
  auditiva: 'discapacidad auditiva',
  cognitiva: 'necesidades cognitivas',
  sensorial: 'sensibilidad sensorial',
};

/** Inicio: qué buscamos para ti, sitios guardados y lo último que has contado. */
@Component({
  selector: 'app-home-page',
  imports: [RouterLink, MobileHeader, Icon, PlacePin],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './home.page.html',
})
export class HomePage {
  protected readonly auth = inject(AuthStore);
  protected readonly saved = inject(SavedStore);
  protected readonly reviews = inject(ReviewsStore);
  protected readonly profile = inject(ProfileStore);
  protected readonly fit = inject(FitStore);

  protected readonly recentSaved = computed(() => this.saved.places().slice(0, 3));
  protected readonly recentReviews = computed(() => this.reviews.items().slice(0, 3));
  protected readonly dayMonth = dayMonth;

  protected readonly needSummary = computed(() => {
    const selected = this.profile.selectedNeeds();
    if (selected.size === 0) {
      return 'Elige tus necesidades para buscar sitios pensados para ti';
    }
    const phrases = [...selected].map((key) => {
      const need = FUNCTIONAL_NEEDS.find((item) => item.key === key);
      return NEED_PHRASES[key] ?? need?.label.toLocaleLowerCase('es') ?? key.replaceAll('_', ' ');
    });
    return `Buscamos sitios para ${joinNames(phrases)}`;
  });

  constructor() {
    void this.saved.refresh();
    void this.profile.load();
    effect(() => {
      const places = this.saved.places();
      this.auth.user();
      untracked(() => void this.fit.ensureLoaded(places.map((place) => place.id)));
    });
  }

  protected pinState(place: Place): AccessibilityState {
    const fit = this.fit.resultFor(place.id);
    return fit?.available && fit.result ? FIT_RESULT_META[fit.result].state : place.overallState;
  }

  protected rowText(place: Place): string {
    return (
      fitLabelText(this.fit.resultFor(place.id)) ??
      ACCESSIBILITY_STATE_META[place.overallState].label
    );
  }
}
