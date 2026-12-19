import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * Bloque decorativo de un skeleton screen. El tamano y los radios se pasan
 * con clases utilitarias desde el componente que lo usa (`h-4 w-2/3
 * rounded-full`, `size-10 rounded-xl`...). Los skeletons siempre son
 * decorativos: el contenedor que los agrupa se marca `aria-hidden="true"` y
 * la region carga con `aria-busy` + un `role="status"` que anuncia el final.
 */
@Component({
  selector: 'app-skeleton',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '',
  host: {
    class: 'ap-skeleton block',
    'aria-hidden': 'true',
  },
})
export class Skeleton {}
