/**
 * RS ANIME03 player glyphs: crisp line icons drawn on one 24px grid
 * (play/pause/next are solid). No filters, glow or shadows — they sit bare
 * on the video and get contrast from the controls scrim.
 */
export type PlayerGlyphName =
  | "back" | "fit" | "server" | "cc" | "lock" | "unlock" | "close" | "replay" | "forward" | "play" | "pause"
  | "volume" | "mute" | "audio" | "next" | "settings" | "expand" | "shrink" | "chevron"
  | "bookmark" | "bookmarked" | "share" | "download" | "library";

function paths(name: PlayerGlyphName) {
  switch (name) {
    case "back": return <path d="M15 5l-7 7 7 7" />;
    case "fit": return <><path d="M4 9V6a2 2 0 0 1 2-2h3M15 4h3a2 2 0 0 1 2 2v3M20 15v3a2 2 0 0 1-2 2h-3M9 20H6a2 2 0 0 1-2-2v-3" /><rect x="8.5" y="8.5" width="7" height="7" rx="1.5" /></>;
    case "server": return <><rect x="3.5" y="4.5" width="17" height="6" rx="2" /><rect x="3.5" y="13.5" width="17" height="6" rx="2" /><path d="M7.5 7.5h.01M7.5 16.5h.01" strokeWidth={2.8} /></>;
    case "cc": return <><rect x="3" y="5" width="18" height="14" rx="3" /><path d="M10.5 10.3a2.2 2.2 0 1 0 0 3.4M16.5 10.3a2.2 2.2 0 1 0 0 3.4" /></>;
    case "lock": return <><rect x="5" y="10.5" width="14" height="10" rx="2.5" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" /></>;
    case "unlock": return <><rect x="5" y="10.5" width="14" height="10" rx="2.5" /><path d="M8 10.5V8a4 4 0 0 1 7.6-1.7" /></>;
    case "close": return <path d="M6 6l12 12M18 6 6 18" />;
    case "replay": return <><path d="M5 12.5A7 7 0 1 0 7.2 7.3" /><path d="M7.6 3.6 7 7.6l4 .6" /></>;
    case "forward": return <><path d="M19 12.5A7 7 0 1 1 16.8 7.3" /><path d="M16.4 3.6l.6 4-4 .6" /></>;
    case "play": return <path d="M8 5.6v12.8a1.1 1.1 0 0 0 1.7.93l10-6.4a1.1 1.1 0 0 0 0-1.86l-10-6.4A1.1 1.1 0 0 0 8 5.6Z" fill="currentColor" stroke="none" />;
    case "pause": return <><rect x="6.5" y="5" width="3.6" height="14" rx="1.2" fill="currentColor" stroke="none" /><rect x="13.9" y="5" width="3.6" height="14" rx="1.2" fill="currentColor" stroke="none" /></>;
    case "volume": return <><path d="M4.5 9.5h3l4-3.5v12l-4-3.5h-3z" /><path d="M15.5 9.2a3.8 3.8 0 0 1 0 5.6M18.2 6.6a7.5 7.5 0 0 1 0 10.8" /></>;
    case "mute": return <><path d="M4.5 9.5h3l4-3.5v12l-4-3.5h-3z" /><path d="m15.5 9.5 5 5M20.5 9.5l-5 5" /></>;
    case "audio": return <><path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v8a2.5 2.5 0 0 1-2.5 2.5H11l-4 3.5V17h-.5A2.5 2.5 0 0 1 4 14.5z" /><path d="M8.5 9.2v3M12 8v5.5M15.5 9.2v3" /></>;
    case "next": return <><path d="M6 6.3v11.4a.9.9 0 0 0 1.4.74l8-5.7a.9.9 0 0 0 0-1.48l-8-5.7A.9.9 0 0 0 6 6.3Z" fill="currentColor" stroke="none" /><path d="M18.5 6v12" /></>;
    case "settings": return <><path d="M12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4Z" /><path d="M19.4 13.5a7.7 7.7 0 0 0 0-3l2-1.5-2-3.4-2.3 1a7.6 7.6 0 0 0-2.6-1.5L14.2 2.6h-4.4l-.3 2.5a7.6 7.6 0 0 0-2.6 1.5l-2.3-1-2 3.4 2 1.5a7.7 7.7 0 0 0 0 3l-2 1.5 2 3.4 2.3-1a7.6 7.6 0 0 0 2.6 1.5l.3 2.5h4.4l.3-2.5a7.6 7.6 0 0 0 2.6-1.5l2.3 1 2-3.4z" /></>;
    case "expand": return <path d="M4 9V5h4M16 5h4v4M20 15v4h-4M8 19H4v-4" />;
    case "shrink": return <path d="M8 4v4H4M20 8h-4V4M16 20v-4h4M4 16h4v4" />;
    case "chevron": return <path d="m7 10 5 5 5-5" />;
    case "bookmark": return <path d="M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1Z" />;
    case "bookmarked": return <><path d="M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1Z" fill="currentColor" /><path d="m9.4 9.8 1.8 1.8 3.4-3.4" stroke="hsl(var(--background))" /></>;
    case "share": return <><path d="M12 15V4M8 7.5 12 3.5l4 4" /><path d="M7 11H6a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2h-1" /></>;
    case "download": return <><path d="M12 4v11M7.5 10.5 12 15l4.5-4.5" /><path d="M5 19.5h14" /></>;
    case "library": return <><rect x="4" y="4" width="16" height="16" rx="3" /><path d="M8.5 9h7M8.5 12.5h7M8.5 16h4" /></>;
  }
}

export function PlayerGlyph({ name, className = "" }: { name: PlayerGlyphName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`pg-glyph ${className}`} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths(name)}
    </svg>
  );
}
