import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { AuthStore } from '../../../../core/auth/auth.store';
import { SavedStore } from '../../../saved';
import { ReviewsStore } from '../../../reviews';
import { ProfileStore } from '../../../profile';
import { Icon } from '../../../../shared/ui/icon/icon';
import {
  AccessibilityChip,
  AccessibilityLegend,
  PLACE_CATEGORY_META,
  type Place,
} from '../../../places';

/** Inicio de escritorio: resumen personal, accesos rápidos y actividad. */
@Component({
  selector: 'app-home-page',
  imports: [RouterLink, Icon, AccessibilityChip, AccessibilityLegend],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './home.page.html',
})
export class HomePage {
  protected readonly auth = inject(AuthStore);
  protected readonly saved = inject(SavedStore);
  protected readonly reviews = inject(ReviewsStore);
  protected readonly profile = inject(ProfileStore);

  protected readonly recentSaved = computed(() => this.saved.places().slice(0, 4));

  constructor() {
    void this.saved.refresh();
    void this.profile.load();
  }

  protected categoryIcon(place: Place): string {
    return PLACE_CATEGORY_META[place.category].icon;
  }
}
