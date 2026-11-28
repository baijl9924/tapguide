import type { Point, Rect, ScreenCircle, Size, TargetCircle } from './types';

export const MIN_TARGET_COORD = 0.04;
export const MAX_TARGET_COORD = 0.96;
export const MIN_TARGET_RADIUS = 0.04;
export const MAX_TARGET_RADIUS = 0.3;

export function clamp(value: number, min: number, max: number): number {
  if (Number.isNaN(value)) return min;
  return Math.min(max, Math.max(min, value));
}

/**
 * Clamp target coordinates into safe normalized image bounds.
 */
export function clampTarget(target: TargetCircle): TargetCircle {
  return {
    x: clamp(target.x, MIN_TARGET_COORD, MAX_TARGET_COORD),
    y: clamp(target.y, MIN_TARGET_COORD, MAX_TARGET_COORD),
    r: clamp(target.r, MIN_TARGET_RADIUS, MAX_TARGET_RADIUS),
  };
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
    // Image is wider than container -> constrained by container width
    width = container.width;
    height = container.width / imageRatio;
  } else {
    // Image is taller or equal -> constrained by container height
    height = container.height;
    width = container.height * imageRatio;
  }

  const x = (container.width - width) / 2;
  const y = (container.height - height) / 2;

  return { x, y, width, height };
}

/**
 * Converts a normalized [0, 1] image point to pixel coordinates in the container.
 */
export function imageToScreenPoint(normPoint: Point, renderedRect: Rect): Point {
  return {
    x: renderedRect.x + normPoint.x * renderedRect.width,
    y: renderedRect.y + normPoint.y * renderedRect.height,
  };
}

/**
 * Converts a container pixel coordinate to normalized [0, 1] image coordinates.
 * Returns null if the point falls outside the rendered image bounds or rect is empty.
 */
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

/**
 * Converts a container pixel coordinate to normalized image coordinates clamped to safe bounds.
 * Useful when dragging a target circle inside the creator editor.
 */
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
 * Converts a normalized TargetCircle into screen pixels relative to the container.
 * Uses min(width, height) as radius reference so the red circle stays circular on every aspect ratio.
 */
export function targetToScreenCircle(
  target: TargetCircle,
  renderedRect: Rect,
): ScreenCircle {
  const center = imageToScreenPoint({ x: target.x, y: target.y }, renderedRect);
  const shortSide = Math.min(renderedRect.width, renderedRect.height);
  return {
    cx: center.x,
    cy: center.y,
    radiusPx: target.r * shortSide,
  };
}
