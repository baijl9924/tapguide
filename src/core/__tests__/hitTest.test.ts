import { describe, expect, it } from 'vitest';
import {
  DEFAULT_HIT_TOLERANCE,
  hitTest,
  hitTestScreen,
  MIN_EFFECTIVE_RADIUS_PX,
} from '../hitTest';

describe('hitTest (normalized image space)', () => {
  const target = { x: 0.5, y: 0.5, r: 0.1 };

  it('hits accurately at exact target center', () => {
    const res = hitTest({ x: 0.5, y: 0.5 }, target);
    expect(res.hit).toBe(true);
    expect(res.distancePx).toBe(0);
    expect(res.normalizedDistance).toBe(0);
  });

  it('hits inside the visual radius', () => {
    const res = hitTest({ x: 0.55, y: 0.5 }, target);
    expect(res.hit).toBe(true);
  });

  it('hits within the default 20% tolerance halo (e.g., 1.15x radius)', () => {
    const res = hitTest({ x: 0.5 + 0.115, y: 0.5 }, target, DEFAULT_HIT_TOLERANCE);
    expect(res.hit).toBe(true);
    expect(res.effectiveRadiusPx).toBeCloseTo(0.12, 6);
  });

  it('hits on the exact inclusive boundary (distance === effectiveRadius)', () => {
    const res = hitTest({ x: 0.62, y: 0.5 }, target, 1.2);
    expect(res.hit).toBe(true);
    expect(res.normalizedDistance).toBeCloseTo(1, 6);
  });

  it('misses just outside the 20% tolerance halo', () => {
    const res = hitTest({ x: 0.625, y: 0.5 }, target, 1.2);
    expect(res.hit).toBe(false);
    expect(res.normalizedDistance).toBeGreaterThan(1);
  });

  it('respects 9:16 portrait aspect ratio so circle stays round in real pixels', () => {
    // 540 x 960 image, shortSide = 540, r = 0.1 => 54px, with 1.2 tolerance => 64.8px
    const imgSize = { width: 540, height: 960 };
    // Vertical offset of 60px is dy = 60/960 = 0.0625 -> should HIT
    expect(hitTest({ x: 0.5, y: 0.5 + 60 / 960 }, target, 1.2, imgSize).hit).toBe(true);
    // Vertical offset of 70px is dy = 70/960 -> should MISS
    expect(hitTest({ x: 0.5, y: 0.5 + 70 / 960 }, target, 1.2, imgSize).hit).toBe(false);
    // Horizontal offset of 60px is dx = 60/540 = 0.1111 -> should HIT
    expect(hitTest({ x: 0.5 + 60 / 540, y: 0.5 }, target, 1.2, imgSize).hit).toBe(true);
    // Horizontal offset of 70px -> should MISS
    expect(hitTest({ x: 0.5 + 70 / 540, y: 0.5 }, target, 1.2, imgSize).hit).toBe(false);
  });

  it('handles 45-degree diagonal hits and misses accurately', () => {
    const diagHit = (0.12 / Math.SQRT2) * 0.95;
    const diagMiss = (0.12 / Math.SQRT2) * 1.05;
    expect(hitTest({ x: 0.5 + diagHit, y: 0.5 + diagHit }, target, 1.2).hit).toBe(true);
    expect(hitTest({ x: 0.5 + diagMiss, y: 0.5 + diagMiss }, target, 1.2).hit).toBe(false);
  });

  it('enforces minimum safety tolerance floor of 0.5 when given invalid low tolerance', () => {
    const res = hitTest({ x: 0.54, y: 0.5 }, target, 0.01);
    expect(res.effectiveRadiusPx).toBeCloseTo(0.05, 6);
    expect(res.hit).toBe(true);
  });

  it('supports stricter tolerance (1.0 = no halo) and wider tolerance (1.5)', () => {
    expect(hitTest({ x: 0.61, y: 0.5 }, target, 1.0).hit).toBe(false);
    expect(hitTest({ x: 0.64, y: 0.5 }, target, 1.5).hit).toBe(true);
  });
});

describe('hitTestScreen (container pixel coordinates)', () => {
  const rect = { x: 100, y: 20, width: 300, height: 600 };
  const target = { x: 0.5, y: 0.5, r: 0.1 }; // center (250, 320), radius 30px, 1.2x => 36px

  it('hits at center and within 36px effective radius', () => {
    expect(hitTestScreen({ x: 250, y: 320 }, target, rect).hit).toBe(true);
    expect(hitTestScreen({ x: 285, y: 320 }, target, rect).hit).toBe(true);
    expect(hitTestScreen({ x: 250, y: 356 }, target, rect).hit).toBe(true);
  });

  it('misses outside 36px effective radius', () => {
    expect(hitTestScreen({ x: 288, y: 320 }, target, rect).hit).toBe(false);
    expect(hitTestScreen({ x: 100, y: 20 }, target, rect).hit).toBe(false);
  });

  it('applies MIN_EFFECTIVE_RADIUS_PX floor on very small targets/screens for elder accessibility', () => {
    const tinyRect = { x: 0, y: 0, width: 200, height: 350 };
    const smallTarget = { x: 0.5, y: 0.5, r: 0.05 }; // 10px * 1.2 = 12px < 28px floor
    const res = hitTestScreen({ x: 100 + 25, y: 175 }, smallTarget, tinyRect);
    expect(res.effectiveRadiusPx).toBe(MIN_EFFECTIVE_RADIUS_PX);
    expect(res.hit).toBe(true);
  });

  it('returns miss safely when renderedRect has zero width or height', () => {
    const res = hitTestScreen({ x: 0, y: 0 }, target, { x: 0, y: 0, width: 0, height: 0 });
    expect(res.hit).toBe(false);
    expect(res.effectiveRadiusPx).toBe(0);
  });

  it('correctly hits a corner target like bottom-right tab button', () => {
    const cornerTarget = { x: 0.874, y: 0.944, r: 0.11 };
    const cx = rect.x + 0.874 * rect.width;
    const cy = rect.y + 0.944 * rect.height;
    expect(hitTestScreen({ x: cx - 10, y: cy + 10 }, cornerTarget, rect).hit).toBe(true);
    expect(hitTestScreen({ x: rect.x + 20, y: rect.y + 20 }, cornerTarget, rect).hit).toBe(false);
  });

  it('supports wide rounded-rectangle targets in both image space and screen space', () => {
    const rowTarget = { x: 0.5, y: 0.36, r: 0.12, shape: 'rect' as const, w: 0.9, h: 0.11 };
    // Tapping near far left edge of the wide row should HIT
    expect(hitTest({ x: 0.1, y: 0.36 }, rowTarget, 1.2, { width: 540, height: 960 }).hit).toBe(true);
    // Tapping far below the row should MISS
    expect(hitTest({ x: 0.5, y: 0.65 }, rowTarget, 1.2, { width: 540, height: 960 }).hit).toBe(false);

    // Screen space rect hit test
    const leftEdgePt = { x: rect.x + 0.12 * rect.width, y: rect.y + 0.36 * rect.height };
    const farBelowPt = { x: rect.x + 0.5 * rect.width, y: rect.y + 0.7 * rect.height };
    expect(hitTestScreen(leftEdgePt, rowTarget, rect).hit).toBe(true);
    expect(hitTestScreen(farBelowPt, rowTarget, rect).hit).toBe(false);
  });
});
