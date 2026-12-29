import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { ACCESSIBILITY_STATE_META, type AccessibilityState } from '../domain/accessibility.models';

/**
 * Marcador único de AccessPath: mismo dibujo siempre, solo cambia el color. El
 * mapa (Leaflet necesita una cadena) y las listas usan esta misma función.
 */
export function placePinSvg(state: AccessibilityState, width = 27): string {
  const color = ACCESSIBILITY_STATE_META[state].markerHex;
  const height = Math.round((width * 40.6) / 28);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="-0.5 0 28 40.6" aria-hidden="true" focusable="false"><path d="M13.5 1C6.6 1 1 6.6 1 13.5C1 22.9 13.5 39.2 13.5 39.2S26 22.9 26 13.5C26 6.6 20.4 1 13.5 1Z" fill="${color}" stroke="#ffffff" stroke-width="1.5"/><circle cx="13.5" cy="13.2" r="8.6" fill="#ffffff"/><circle cx="13.5" cy="8.1" r="1.55" fill="#1f1f1f"/><path d="M8.8 11.2L13.5 12L18.2 11.2M13.5 12V14.6L11.6 18.8M13.5 14.6L15.4 18.8" fill="none" stroke="#1f1f1f" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

/** Decorativo: el estado siempre debe ir también en texto junto al marcador. */
@Component({
  selector: 'app-place-pin',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-flex flex-none', 'aria-hidden': 'true' },
  template: `
    <svg
      [attr.width]="width()"
      [attr.height]="height()"
      viewBox="-0.5 0 28 40.6"
      fill="none"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <path
        d="M13.5 1C6.6 1 1 6.6 1 13.5C1 22.9 13.5 39.2 13.5 39.2S26 22.9 26 13.5C26 6.6 20.4 1 13.5 1Z"
        [attr.fill]="color()"
        stroke="#ffffff"
        stroke-width="1.5"
      />
      <circle cx="13.5" cy="13.2" r="8.6" fill="#ffffff" />
      <circle cx="13.5" cy="8.1" r="1.55" fill="#1f1f1f" />
      <path
        d="M8.8 11.2L13.5 12L18.2 11.2M13.5 12V14.6L11.6 18.8M13.5 14.6L15.4 18.8"
        stroke="#1f1f1f"
        stroke-width="1.7"
      />
    </svg>
  `,
})
export class PlacePin {
  readonly state = input.required<AccessibilityState>();
  readonly width = input(24);
  protected readonly height = computed(() => Math.round((this.width() * 40.6) / 28));
  protected readonly color = computed(() => ACCESSIBILITY_STATE_META[this.state()].markerHex);
}
