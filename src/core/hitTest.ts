import { targetToScreenCircle } from './geometry';
import type { HitTestResult, Point, Rect, Size, TargetCircle } from './types';

/** Default 20% tolerance expansion for older adults with finger drift or slight tremor. */
export const DEFAULT_HIT_TOLERANCE = 1.2;

/** Minimum forgiving hit radius in screen pixels (~56px diameter) for comfortable tapping. */
export const MIN_EFFECTIVE_RADIUS_PX = 28;

/**
 * Pure hit test in normalized image space.
 * Supports both circular targets and rounded-rectangle targets (wide buttons / list rows).
 */
export function hitTest(
  point: Point,
  target: TargetCircle,
  tolerance = DEFAULT_HIT_TOLERANCE,
  imageSize: Size = { width: 1, height: 1 },
): HitTestResult {
  const safeTolerance = Math.max(0.5, tolerance);
  const w = imageSize.width > 0 ? imageSize.width : 1;
  const h = imageSize.height > 0 ? imageSize.height : 1;
  const shortSide = Math.min(w, h);

  const dx = (point.x - target.x) * w;
  const dy = (point.y - target.y) * h;

  if (target.shape === 'rect') {
    const halfW = ((target.w ?? target.r * 2.8) * w) / 2;
    const halfH = ((target.h ?? target.r * 1.35) * h) / 2;
    const pad = Math.min(halfW, halfH) * Math.max(0, safeTolerance - 1);
    const effHalfW = halfW + pad;
    const effHalfH = halfH + pad;
    const excessX = Math.max(0, Math.abs(dx) - effHalfW);
    const excessY = Math.max(0, Math.abs(dy) - effHalfH);
    const distancePx = Math.hypot(excessX, excessY);
    const effectiveRadiusPx = Math.min(effHalfW, effHalfH);
    return {
      hit: distancePx === 0,
      distancePx,
      effectiveRadiusPx,
      normalizedDistance:
        distancePx === 0
          ? Math.max(Math.abs(dx) / Math.max(1e-6, effHalfW), Math.abs(dy) / Math.max(1e-6, effHalfH))
          : 1 + distancePx / Math.max(1e-6, effectiveRadiusPx),
    };
  }

  const distancePx = Math.hypot(dx, dy);
  const effectiveRadiusPx = target.r * shortSide * safeTolerance;
  const normalizedDistance =
    effectiveRadiusPx > 0 ? distancePx / effectiveRadiusPx : Number.POSITIVE_INFINITY;

  return {
    hit: distancePx <= effectiveRadiusPx,
    distancePx,
    effectiveRadiusPx,
    normalizedDistance,
  };
}

/**
 * Hit test in container screen pixel coordinates against a target mapped onto renderedRect.
 * Supports both circles and rounded rectangles with accessible minimum touch targets.
 */
export function hitTestScreen(
  screenPoint: Point,
  target: TargetCircle,
  renderedRect: Rect,
  tolerance = DEFAULT_HIT_TOLERANCE,
  minRadiusPx = MIN_EFFECTIVE_RADIUS_PX,
): HitTestResult {
  if (renderedRect.width <= 0 || renderedRect.height <= 0) {
    return {
      hit: false,
      distancePx: Number.POSITIVE_INFINITY,
      effectiveRadiusPx: 0,
      normalizedDistance: Number.POSITIVE_INFINITY,
    };
  }

  const safeTolerance = Math.max(0.5, tolerance);
  const screenShape = targetToScreenCircle(target, renderedRect);
  const dx = screenPoint.x - screenShape.cx;
  const dy = screenPoint.y - screenShape.cy;

  if (screenShape.shape === 'rect') {
    const pad = Math.max(8, Math.min(screenShape.widthPx, screenShape.heightPx) * 0.14) * safeTolerance;
    const effHalfW = Math.max(minRadiusPx, screenShape.widthPx / 2 + pad);
    const effHalfH = Math.max(minRadiusPx, screenShape.heightPx / 2 + pad);
    const excessX = Math.max(0, Math.abs(dx) - effHalfW);
    const excessY = Math.max(0, Math.abs(dy) - effHalfH);
    const distancePx = Math.hypot(excessX, excessY);
    const effectiveRadiusPx = Math.min(effHalfW, effHalfH);
    return {
      hit: distancePx === 0,
      distancePx,
      effectiveRadiusPx,
      normalizedDistance:
        distancePx === 0
          ? Math.max(Math.abs(dx) / effHalfW, Math.abs(dy) / effHalfH)
          : 1 + distancePx / effectiveRadiusPx,
    };
  }

  const distancePx = Math.hypot(dx, dy);
  const effectiveRadiusPx = Math.max(
    minRadiusPx,
    screenShape.radiusPx * safeTolerance,
  );
  const normalizedDistance =
    effectiveRadiusPx > 0 ? distancePx / effectiveRadiusPx : Number.POSITIVE_INFINITY;

  return {
    hit: distancePx <= effectiveRadiusPx,
    distancePx,
    effectiveRadiusPx,
    normalizedDistance,
  };
}
