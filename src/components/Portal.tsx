import React, { createContext, Fragment, ReactNode, useContext, useEffect, useMemo, useRef, useState } from 'react';

// Renders sheets and dialogs at the root, above the bottom bar, wherever they are declared.
type Api = { mount: (k: string, n: ReactNode) => void; unmount: (k: string) => void };
const Ctx = createContext<Api | null>(null);
let seq = 0;

export function PortalHost({ children, tail }: { children: ReactNode; tail?: ReactNode }) {
  const [items, setItems] = useState<[string, ReactNode][]>([]);
  const api = useMemo<Api>(() => ({
    mount: (k, n) => setItems((p) => {
      const i = p.findIndex((x) => x[0] === k);
      if (i < 0) return [...p, [k, n]];
      const c = p.slice();
      c[i] = [k, n];
      return c;
    }),
    unmount: (k) => setItems((p) => p.filter((x) => x[0] !== k)),
  }), []);
  return (
    <Ctx.Provider value={api}>
      {children}
      {items.map(([k, n]) => <Fragment key={k}>{n}</Fragment>)}
      {tail}
    </Ctx.Provider>
  );
}

export function Portal({ children }: { children: ReactNode }) {
  const api = useContext(Ctx)!;
  const id = useRef(`p${++seq}`).current;
  useEffect(() => { api.mount(id, children); });
  useEffect(() => () => api.unmount(id), []); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
