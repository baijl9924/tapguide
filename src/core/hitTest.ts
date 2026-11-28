import { targetToScreenCircle } from './geometry';
import type { HitTestResult, Point, Rect, Size, TargetCircle } from './types';

/** Default 20% tolerance expansion for older adults with finger drift or slight tremor. */
export const DEFAULT_HIT_TOLERANCE = 1.2;

/** Minimum forgiving hit radius in screen pixels (~56px diameter) for comfortable tapping. */
export const MIN_EFFECTIVE_RADIUS_PX = 28;

/**
 * Pure hit test in normalized image space.
 * Accepts optional image dimensions so distance calculation accounts for non-square aspect ratios.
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
 * Applies both the relative tolerance multiplier and a minimum accessible pixel radius.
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
  const screenCircle = targetToScreenCircle(target, renderedRect);
  const dx = screenPoint.x - screenCircle.cx;
  const dy = screenPoint.y - screenCircle.cy;
  const distancePx = Math.hypot(dx, dy);
  const effectiveRadiusPx = Math.max(
    minRadiusPx,
    screenCircle.radiusPx * safeTolerance,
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
