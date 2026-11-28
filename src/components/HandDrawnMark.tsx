/**
 * Signature brand visual motif: organic hand-drawn red marker pen loop & arrow.
 * Grounded directly in the real-life gesture of drawing a red circle for parents.
 */

export function BrandMark({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="11" fill="#111827" />
      <path
        d="M9.5 21.5 C8.5 11.5 30.5 8.5 31.5 19 C32.5 29.5 11.5 32.5 10 21 C9.2 15 17 11.5 24 12"
        stroke="#E5252A"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <circle cx="20.5" cy="20.5" r="3.4" fill="#07C160" />
    </svg>
  );
}

export function HandDrawnWordLoop({ children }: { children: string }) {
  return (
    <span className="relative inline-block px-2 py-0.5">
      <span className="relative z-10">{children}</span>
      <svg
        viewBox="0 0 180 76"
        fill="none"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute -inset-x-2 -inset-y-1.5 h-[calc(100%+12px)] w-[calc(100%+16px)]"
      >
        <path
          d="M18 42 C10 15 58 5 102 7 C150 9 175 23 171 42 C167 63 122 71 74 69 C28 67 6 54 11 36 C15 22 44 12 82 11"
          stroke="#E5252A"
          strokeWidth="3.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="tg-pen-stroke"
        />
      </svg>
    </span>
  );
}

export function HandDrawnCurvedArrow({ className = 'w-14 h-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 72 48" fill="none" className={className} aria-hidden="true">
      <path
        d="M4 10 C26 6 44 14 60 36"
        stroke="#E5252A"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path
        d="M50 35 L62 38 L61 25"
        stroke="#E5252A"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
