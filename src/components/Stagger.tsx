// Screens now appear straight away, with no fade. <Stagger> stays as a plain pass-through wrapper so the
// screens that use it need no changes; EnterCtx is kept for the same reason.
import React, { createContext } from 'react';

export const EnterCtx = createContext(0);

export function Stagger({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
