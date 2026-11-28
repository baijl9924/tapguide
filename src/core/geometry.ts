import type { Point, Rect, ScreenCircle, Size, TargetCircle } from './types';

export const MIN_TARGET_COORD = 0.04;
export const MAX_TARGET_COORD = 0.96;
export const MIN_TARGET_RADIUS = 0.04;
export const MAX_TARGET_RADIUS = 0.3;
export const MIN_RECT_DIM = 0.08;
export const MAX_RECT_DIM = 0.94;

export function clamp(value: number, min: number, max: number): number {
  if (Number.isNaN(value)) return min;
  return Math.min(max, Math.max(min, value));
}

/**
 * Clamp target coordinates, radius, and optional rect dimensions into safe normalized bounds.
 */
export function clampTarget(target: TargetCircle): TargetCircle {
  const clamped: TargetCircle = {
    x: clamp(target.x, MIN_TARGET_COORD, MAX_TARGET_COORD),
    y: clamp(target.y, MIN_TARGET_COORD, MAX_TARGET_COORD),
    r: clamp(target.r, MIN_TARGET_RADIUS, MAX_TARGET_RADIUS),
  };
  if (target.shape === 'rect') {
    clamped.shape = 'rect';
    clamped.w = clamp(target.w ?? target.r * 2.8, MIN_RECT_DIM, MAX_RECT_DIM);
    clamped.h = clamp(target.h ?? target.r * 1.35, MIN_RECT_DIM, MAX_RECT_DIM);
  } else if (target.shape === 'circle') {
    clamped.shape = 'circle';
  }
  return clamped;
}

/**
 * Computes the exact rendered rectangle of an image fitted with `object-fit: contain`
 * inside a container of size (container.width x container.height).
 */
export function computeContainRect(container: Size, image: Size): Rect {
  if (
    container.width <= 0 ||
    container.height <= 0 ||
    image.width <= 0 ||
    image.height <= 0
  ) {
    return { x: 0, y: 0, width: 0, height: 0 };
  }

  const containerRatio = container.width / container.height;
  const imageRatio = image.width / image.height;

  let width: number;
  let height: number;

  if (imageRatio > containerRatio) {
    width = container.width;
    height = container.width / imageRatio;
  } else {
    height = container.height;
    width = container.height * imageRatio;
  }

  const x = (container.width - width) / 2;
  const y = (container.height - height) / 2;

  return { x, y, width, height };
}

export function imageToScreenPoint(normPoint: Point, renderedRect: Rect): Point {
  return {
    x: renderedRect.x + normPoint.x * renderedRect.width,
    y: renderedRect.y + normPoint.y * renderedRect.height,
  };
}

export function screenToImagePoint(
  screenPoint: Point,
  renderedRect: Rect,
): Point | null {
  if (renderedRect.width <= 0 || renderedRect.height <= 0) {
    return null;
  }

  const relX = (screenPoint.x - renderedRect.x) / renderedRect.width;
  const relY = (screenPoint.y - renderedRect.y) / renderedRect.height;

  if (relX < 0 || relX > 1 || relY < 0 || relY > 1) {
    return null;
  }

  return { x: relX, y: relY };
}

export function screenToImagePointClamped(
  screenPoint: Point,
  renderedRect: Rect,
): Point {
  if (renderedRect.width <= 0 || renderedRect.height <= 0) {
    return { x: 0.5, y: 0.5 };
  }

  const relX = (screenPoint.x - renderedRect.x) / renderedRect.width;
  const relY = (screenPoint.y - renderedRect.y) / renderedRect.height;

  return {
    x: clamp(relX, MIN_TARGET_COORD, MAX_TARGET_COORD),
    y: clamp(relY, MIN_TARGET_COORD, MAX_TARGET_COORD),
  };
}

/**
 * Converts a normalized TargetCircle (circle or rounded rect) into screen pixels
 * relative to the stage container.
 */
export function targetToScreenCircle(
  target: TargetCircle,
  renderedRect: Rect,
): ScreenCircle {
  const center = imageToScreenPoint({ x: target.x, y: target.y }, renderedRect);
  const shortSide = Math.min(renderedRect.width, renderedRect.height);
  const radiusPx = target.r * shortSide;
  const shape = target.shape === 'rect' ? 'rect' : 'circle';

  if (shape === 'rect') {
    const widthPx = Math.max(
      radiusPx * 2,
      (target.w ?? target.r * 2.8) * renderedRect.width,
    );
    const heightPx = Math.max(
      44,
      (target.h ?? target.r * 1.35) * renderedRect.height,
    );
    return {
      cx: center.x,
      cy: center.y,
      radiusPx,
      shape: 'rect',
      widthPx,
      heightPx,
    };
  }

  return {
    cx: center.x,
    cy: center.y,
    radiusPx,
    shape: 'circle',
    widthPx: radiusPx * 2,
    heightPx: radiusPx * 2,
  };
}
