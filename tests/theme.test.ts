import { dark, light } from '@/theme/colors';
import { radius, spacing } from '@/theme/tokens';

describe('theme tokens', () => {
  it('define paletas light y dark completas y distintas entre sí', () => {
    const lightKeys = Object.keys(light).sort();
    const darkKeys = Object.keys(dark).sort();
    expect(lightKeys).toEqual(darkKeys);
    expect(light.background).not.toBe(dark.background);
    expect(light.text).not.toBe(dark.text);
  });

  it('todos los colores son hex válidos', () => {
    const hex = /^#[0-9A-Fa-f]{6}$/;
    for (const value of Object.values(light)) {
      expect(value).toMatch(hex);
    }
    for (const value of Object.values(dark)) {
      expect(value).toMatch(hex);
    }
  });

  it('spacing es una escala estrictamente creciente', () => {
    const values = Object.values(spacing);
    for (let i = 1; i < values.length; i++) {
      expect(values[i]).toBeGreaterThan(values[i - 1]);
    }
  });

  it('radius incluye un valor "pill" mayor que los demás', () => {
    expect(radius.pill).toBeGreaterThan(radius.lg);
    expect(radius.lg).toBeGreaterThan(radius.md);
    expect(radius.md).toBeGreaterThan(radius.sm);
  });
});
