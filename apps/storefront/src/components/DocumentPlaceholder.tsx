import { cn } from '@/lib/utils';

interface DocumentPlaceholderProps {
  /** Text printed at the bottom of the document, like a file-type label (e.g. "HEIC"). */
  label?: string;
  /** Accessible label. When `decorative` is set the SVG is hidden from assistive tech. */
  decorative?: boolean;
  className?: string;
}

/**
 * Document-style image placeholder modelled on the macOS file-card icon:
 * a soft white rounded sheet with a folded top-right corner, a grey picture
 * glyph and an uppercase label along the bottom. Scales crisply to any size.
 */
export function DocumentPlaceholder({
  label = 'Image',
  decorative = false,
  className,
}: DocumentPlaceholderProps) {
  const text = (label || 'Image').trim().toUpperCase();
  const fontSize =
    text.length <= 4 ? 104 : text.length <= 6 ? 88 : text.length <= 9 ? 72 : text.length <= 12 ? 60 : 50;
  const letterSpacing = Math.round(fontSize * 0.14);
  const baseline = Math.round(852 + fontSize * 0.34);

  return (
    <svg
      viewBox="0 0 1024 1024"
      className={cn('doc-shadow block h-full w-full select-none', className)}
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : `${label} — image placeholder`}
      aria-hidden={decorative || undefined}
      focusable="false"
    >
      <defs>
        <linearGradient id="doc-paper" x1="0" y1="0" x2="0.85" y2="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="0.55" stopColor="#F7F7F6" />
          <stop offset="1" stopColor="#E9E9E8" />
        </linearGradient>
        <linearGradient id="doc-fold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#F1F1F0" />
        </linearGradient>
        <clipPath id="doc-frame-clip">
          <rect x="354" y="392" width="316" height="240" rx="22" />
        </clipPath>
      </defs>

      {/* Sheet with folded top-right corner */}
      <path
        d="M 214 72 H 598 L 842 312 V 922 Q 842 954 810 954 H 214 Q 182 954 182 922 V 104 Q 182 72 214 72 Z"
        fill="url(#doc-paper)"
      />
      {/* Soft inner rim highlight */}
      <path
        d="M 218 80 H 590 L 834 316 V 918 Q 834 946 806 946 H 218 Q 190 946 190 918 V 108 Q 190 80 218 80 Z"
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity="0.75"
        strokeWidth="3"
      />

      {/* Folded flap */}
      <path
        d="M 600 76 L 838 310 H 650 Q 616 310 614 276 Z"
        fill="url(#doc-fold)"
        style={{ filter: 'drop-shadow(-2px 3px 3px rgba(28,25,23,0.16))' }}
      />

      {/* Picture glyph — frame, sun, mountains */}
      <rect
        x="339"
        y="378"
        width="346"
        height="268"
        rx="34"
        fill="#FAFAF9"
        fillOpacity="0.6"
        stroke="#A8A8A7"
        strokeWidth="28"
      />
      <circle cx="447" cy="470" r="32" fill="#A8A8A7" />
      <g clipPath="url(#doc-frame-clip)">
        <path
          d="M 348 656 L 412 574 Q 430 550 448 574 L 484 612 L 534 544 Q 552 520 570 544 L 678 660 V 700 H 348 Z"
          fill="#A8A8A7"
          stroke="#A8A8A7"
          strokeWidth="10"
          strokeLinejoin="round"
        />
      </g>

      {/* Label */}
      <text
        x="512"
        y={baseline}
        textAnchor="middle"
        fill="#A8A8A7"
        fontFamily="var(--font-montserrat), 'Montserrat', 'Helvetica Neue', Arial, sans-serif"
        fontWeight={300}
        fontSize={fontSize}
        letterSpacing={letterSpacing}
      >
        {text}
      </text>
    </svg>
  );
}
