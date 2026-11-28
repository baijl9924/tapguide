import { describe, expect, it } from 'vitest';
import {
  clamp,
  clampTarget,
  computeContainRect,
  imageToScreenPoint,
  MAX_TARGET_COORD,
  MAX_TARGET_RADIUS,
  MIN_TARGET_COORD,
  MIN_TARGET_RADIUS,
  screenToImagePoint,
  screenToImagePointClamped,
  targetToScreenCircle,
} from '../geometry';

describe('geometry: clamp & clampTarget', () => {
  it('clamps numbers within [min, max] and handles NaN', () => {
    expect(clamp(0.5, 0, 1)).toBe(0.5);
    expect(clamp(-2, 0, 1)).toBe(0);
    expect(clamp(5, 0, 1)).toBe(1);
    expect(clamp(Number.NaN, 0.04, 0.96)).toBe(0.04);
  });

  it('clamps target circle coordinates and radius to safe bounds', () => {
    expect(clampTarget({ x: -0.5, y: 1.5, r: 0.001 })).toEqual({
      x: MIN_TARGET_COORD,
      y: MAX_TARGET_COORD,
      r: MIN_TARGET_RADIUS,
    });
    expect(clampTarget({ x: 0.5, y: 0.4, r: 0.99 })).toEqual({
      x: 0.5,
      y: 0.4,
      r: MAX_TARGET_RADIUS,
    });
  });
});

describe('geometry: computeContainRect across screen aspect ratios', () => {
  it('fits a 9:16 portrait screenshot inside a desktop 16:9 container centered horizontally', () => {
    const rect = computeContainRect(
      { width: 1280, height: 720 },
      { width: 540, height: 960 },
    );
    expect(rect.height).toBeCloseTo(720, 5);
    expect(rect.width).toBeCloseTo(405, 5);
    expect(rect.x).toBeCloseTo((1280 - 405) / 2, 5);
    expect(rect.y).toBeCloseTo(0, 5);
  });

  it('fits a 9:16 portrait screenshot inside an iPhone SE viewport (375x500)', () => {
    const rect = computeContainRect(
      { width: 375, height: 500 },
      { width: 540, height: 960 },
    );
    expect(rect.height).toBeCloseTo(500, 5);
    expect(rect.width).toBeCloseTo(281.25, 5);
    expect(rect.x).toBeCloseTo((375 - 281.25) / 2, 5);
    expect(rect.y).toBeCloseTo(0, 5);
  });

  it('fits a 9:16 screenshot inside a very tall narrow phone (360x800) constrained by width', () => {
    const rect = computeContainRect(
      { width: 360, height: 800 },
      { width: 540, height: 960 },
    );
    expect(rect.width).toBeCloseTo(360, 5);
    expect(rect.height).toBeCloseTo(640, 5);
    expect(rect.x).toBeCloseTo(0, 5);
    expect(rect.y).toBeCloseTo(80, 5);
  });

  it('fits a landscape 16:9 image inside a portrait 375x667 phone centered vertically', () => {
    const rect = computeContainRect(
      { width: 375, height: 667 },
      { width: 1600, height: 900 },
    );
    expect(rect.width).toBeCloseTo(375, 5);
    expect(rect.height).toBeCloseTo(210.9375, 4);
    expect(rect.x).toBeCloseTo(0, 5);
    expect(rect.y).toBeCloseTo((667 - 210.9375) / 2, 4);
  });

  it('fits a square 1:1 image into wide and tall containers cleanly', () => {
    const wide = computeContainRect({ width: 800, height: 400 }, { width: 500, height: 500 });
    expect(wide).toEqual({ x: 200, y: 0, width: 400, height: 400 });

    const tall = computeContainRect({ width: 400, height: 800 }, { width: 500, height: 500 });
    expect(tall).toEqual({ x: 0, y: 200, width: 400, height: 400 });
  });

  it('fills completely when container and image share the exact aspect ratio', () => {
    const rect = computeContainRect({ width: 360, height: 640 }, { width: 540, height: 960 });
    expect(rect).toEqual({ x: 0, y: 0, width: 360, height: 640 });
  });

  it('returns zero rect when container or image dimensions are non-positive', () => {
    expect(computeContainRect({ width: 0, height: 600 }, { width: 540, height: 960 })).toEqual({
      x: 0,
      y: 0,
      width: 0,
      height: 0,
    });
    expect(computeContainRect({ width: 400, height: 600 }, { width: -10, height: 960 })).toEqual({
      x: 0,
      y: 0,
      width: 0,
      height: 0,
    });
  });
});

describe('geometry: coordinate round-trips & screen circle projection', () => {
  it('round-trips normalized image point to screen and back with sub-pixel accuracy', () => {
    const rect = computeContainRect({ width: 1024, height: 768 }, { width: 540, height: 960 });
    const orig = { x: 0.874, y: 0.944 };
    const screen = imageToScreenPoint(orig, rect);
    const back = screenToImagePoint(screen, rect);
    expect(back).not.toBeNull();
    expect(back!.x).toBeCloseTo(orig.x, 6);
    expect(back!.y).toBeCloseTo(orig.y, 6);
  });

  it('maps image corners (0,0) and (1,1) to exact rect bounds', () => {
    const rect = { x: 100, y: 50, width: 300, height: 600 };
    expect(imageToScreenPoint({ x: 0, y: 0 }, rect)).toEqual({ x: 100, y: 50 });
    expect(imageToScreenPoint({ x: 1, y: 1 }, rect)).toEqual({ x: 400, y: 650 });
  });

  it('returns null from screenToImagePoint when tapping outside rendered image', () => {
    const rect = { x: 100, y: 50, width: 300, height: 600 };
    expect(screenToImagePoint({ x: 99, y: 100 }, rect)).toBeNull();
    expect(screenToImagePoint({ x: 401, y: 100 }, rect)).toBeNull();
    expect(screenToImagePoint({ x: 200, y: 49 }, rect)).toBeNull();
    expect(screenToImagePoint({ x: 200, y: 651 }, rect)).toBeNull();
  });

  it('returns null from screenToImagePoint when rendered rect is empty', () => {
    expect(screenToImagePoint({ x: 50, y: 50 }, { x: 0, y: 0, width: 0, height: 0 })).toBeNull();
  });

  it('clamps out-of-bounds drag coordinates in screenToImagePointClamped', () => {
    const rect = { x: 100, y: 50, width: 300, height: 600 };
    expect(screenToImagePointClamped({ x: 0, y: 0 }, rect)).toEqual({
      x: MIN_TARGET_COORD,
      y: MIN_TARGET_COORD,
    });
    expect(screenToImagePointClamped({ x: 999, y: 999 }, rect)).toEqual({
      x: MAX_TARGET_COORD,
      y: MAX_TARGET_COORD,
    });
    expect(screenToImagePointClamped({ x: 250, y: 350 }, rect)).toEqual({
      x: 0.5,
      y: 0.5,
    });
  });

  it('returns center (0.5, 0.5) from screenToImagePointClamped on empty rect', () => {
    expect(
      screenToImagePointClamped({ x: 10, y: 10 }, { x: 0, y: 0, width: 0, height: 0 }),
    ).toEqual({ x: 0.5, y: 0.5 });
  });

  it('computes screen circle radius relative to short side for both portrait and landscape rects', () => {
    const portraitRect = { x: 50, y: 0, width: 300, height: 600 };
    const c1 = targetToScreenCircle({ x: 0.5, y: 0.5, r: 0.1 }, portraitRect);
    expect(c1).toEqual({
      cx: 200,
      cy: 300,
      radiusPx: 30,
      shape: 'circle',
      widthPx: 60,
      heightPx: 60,
    });

    const landscapeRect = { x: 0, y: 80, width: 800, height: 400 };
    const c2 = targetToScreenCircle({ x: 0.25, y: 0.5, r: 0.1 }, landscapeRect);
    expect(c2).toEqual({
      cx: 200,
      cy: 280,
      radiusPx: 40,
      shape: 'circle',
      widthPx: 80,
      heightPx: 80,
    });
  });

  it('computes rectangular target dimensions accurately and clamps rect bounds', () => {
    const clamped = clampTarget({ x: 0.5, y: 0.4, r: 0.12, shape: 'rect', w: 2.0, h: 0.01 });
    expect(clamped.shape).toBe('rect');
    expect(clamped.w).toBe(0.94);
    expect(clamped.h).toBe(0.08);

    const rect = { x: 100, y: 20, width: 300, height: 600 };
    const box = targetToScreenCircle(
      { x: 0.5, y: 0.5, r: 0.1, shape: 'rect', w: 0.8, h: 0.12 },
      rect,
    );
    expect(box.shape).toBe('rect');
    expect(box.widthPx).toBeCloseTo(240, 4);
    expect(box.heightPx).toBeCloseTo(72, 4);
  });
});
