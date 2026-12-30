import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { ChipRow } from './chip-row';

@Component({
  imports: [ChipRow],
  template: `<app-chip-row label="Tipo de sitio"
    ><button type="button">Museo</button></app-chip-row
  >`,
})
class Host {}

function setup(scrollLeft: number) {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const root = fixture.nativeElement as HTMLElement;
  const row = root.querySelector<HTMLElement>('[role="group"]')!;
  Object.defineProperties(row, {
    clientWidth: { value: 300 },
    scrollWidth: { value: 900 },
    scrollLeft: { value: scrollLeft },
  });
  row.dispatchEvent(new Event('scroll'));
  fixture.detectChanges();
  return root;
}

describe('ChipRow', () => {
  it('al principio solo avisa por la derecha', () => {
    const root = setup(0);
    expect(root.querySelector('.edge-start')).toBeNull();
    expect(root.querySelector('.edge-end')).not.toBeNull();
  });

  it('en medio avisa por los dos lados', () => {
    const root = setup(200);
    expect(root.querySelectorAll('.edge')).toHaveLength(2);
  });

  it('al final solo avisa por la izquierda', () => {
    const root = setup(600);
    expect(root.querySelector('.edge-start')).not.toBeNull();
    expect(root.querySelector('.edge-end')).toBeNull();
  });

  it('las flechas no entran en el tabulador', () => {
    const buttons = setup(200).querySelectorAll('.edge button');
    expect([...buttons].every((b) => b.getAttribute('tabindex') === '-1')).toBe(true);
  });
});
