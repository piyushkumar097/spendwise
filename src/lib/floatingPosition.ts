export interface FloatingPosition {
  top?: number;
  bottom?: number;
  left: number;
  width: number;
  maxHeight: number;
  placement: 'bottom' | 'top';
}

export interface ComputeFloatingOptions {
  triggerRect: DOMRect;
  estimatedHeight?: number;
  minWidth?: number;
  maxWidth?: number;
  matchTriggerWidth?: boolean;
  align?: 'left' | 'right';
  offset?: number;
}

/**
 * Computes viewport-clamped fixed coordinates so portaled dropdowns never clip
 * inside scroll containers or overflow past viewport edges.
 */
export function computeFloatingPosition({
  triggerRect,
  estimatedHeight = 260,
  minWidth = 180,
  maxWidth,
  matchTriggerWidth = true,
  align = 'left',
  offset = 6
}: ComputeFloatingOptions): FloatingPosition {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 768;
  const margin = 8;

  const baseWidth = matchTriggerWidth ? Math.max(triggerRect.width, minWidth) : minWidth;
  const clampedWidth = Math.min(maxWidth ? Math.min(baseWidth, maxWidth) : baseWidth, vw - margin * 2);

  const preferredLeft = align === 'right' ? triggerRect.right - clampedWidth : triggerRect.left;
  const left = Math.max(margin, Math.min(preferredLeft, vw - clampedWidth - margin));

  const spaceBelow = vh - triggerRect.bottom - offset - margin;
  const spaceAbove = triggerRect.top - offset - margin;
  const flipUp = spaceBelow < Math.min(estimatedHeight, 200) && spaceAbove > spaceBelow;

  if (flipUp) {
    return {
      bottom: Math.max(margin, vh - triggerRect.top + offset),
      left,
      width: clampedWidth,
      maxHeight: Math.max(120, Math.min(300, spaceAbove)),
      placement: 'top'
    };
  }

  return {
    top: triggerRect.bottom + offset,
    left,
    width: clampedWidth,
    maxHeight: Math.max(120, Math.min(300, spaceBelow)),
    placement: 'bottom'
  };
}
