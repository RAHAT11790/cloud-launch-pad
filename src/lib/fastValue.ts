import { db, ref, onValue } from "@/lib/firebase";
import { firebaseRestGet } from "@/lib/firebaseRest";
import { currentGuestId, localGuestPath } from "@/lib/guestPersistence";

/**
 * First paint from one plain HTTPS read, live updates from the realtime socket.
 * On slow/blocked mobile sockets the first snapshot can take a minute; the REST
 * read lands in well under a second. Whichever answers first wins, and once the
 * socket has spoken REST results are ignored so they can never roll data back.
 * Guest-local paths never touch REST (they stay on this device).
 */
export function fastValue(path: string, cb: (value: any) => void, onError?: () => void): () => void {
  let live = false;
  let stopped = false;
  const unsub = onValue(ref(db, path), (snap) => {
    if (stopped) return;
    live = true;
    cb(snap.val());
  }, () => onError?.());
  if (!localGuestPath(path, currentGuestId())) {
    firebaseRestGet<any>(path)
      .then((value) => { if (!live && !stopped) cb(value); })
      .catch(() => {});
  }
  return () => { stopped = true; unsub(); };
}
