/** Android robot head — marks app-only episodes. Pure SVG, inherits currentColor. */
export default function AndroidGlyph({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="currentColor">
      <path d="M6.3 8.7 4.8 6.1a.4.4 0 0 1 .7-.4L7 8.3A9.4 9.4 0 0 1 12 7c1.8 0 3.5.5 5 1.3l1.5-2.6a.4.4 0 0 1 .7.4l-1.5 2.6A8.2 8.2 0 0 1 21.5 15h-19a8.2 8.2 0 0 1 3.8-6.3ZM8 12.6a1 1 0 1 0 0-2 1 1 0 0 0 0 2Zm8 0a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z" />
    </svg>
  );
}
