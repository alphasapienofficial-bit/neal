// Redraws the calling component every `ms` while `on` is true. Timers keep their end time in state and
// work out what is left on each draw, so this is all a countdown needs to move.
import { useEffect, useState } from 'react';

export function useTicker(on: boolean, ms = 500) {
  const [, tick] = useState(0);
  useEffect(() => {
    if (!on) return;
    const id = setInterval(() => tick((n) => n + 1), ms);
    return () => clearInterval(id);
  }, [on, ms]);
}
