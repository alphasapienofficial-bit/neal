// Backup & sync actions for the menu, and the quiet automatic backup when the app goes to the background.
import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { applyBackup, download, fingerprint, makeBackup, remove, signIn as googleIn, signOut as googleOut, SYNC_GAP, upload } from '../api/backup';
import { content } from '../constants/content';
import { useStore } from '../store';

const M = content.menu;

export function useBackup() {
  const { prefs, setPrefs, habits, gym, setHabits, setGym, toast, confirm, pro, openPro } = useStore();
  const [busy, setBusy] = useState(false);
  const sync = prefs.sync;

  const save = async () => {
    const b = makeBackup(habits, gym);
    await upload(b);
    setPrefs((p) => { if (p.sync) { p.sync.at = Date.now(); p.sync.hash = fingerprint(b); } });
  };

  const run = async (job: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    try { await job(); } finally { setBusy(false); }
  };

  // sign in, then restore if there is a backup and this phone has no habits yet, otherwise back up
  const signIn = () => run(async () => {
    if (!pro) { openPro(M.backupPro); return; }
    let who: { email: string; name: string } | null = null;
    try { who = await googleIn(); } catch (e) { toast(M.signInFail); return; }
    if (!who) return;
    setPrefs((p) => { p.sync = { email: who!.email, at: 0, hash: '', name: who!.name }; });
    try {
      const got = await download();
      if (got && !habits.habits.length) { applyBackup(got.data, setHabits, setGym); toast(M.backupRestored, 'good'); return; }
      if (got) { askRestore(got); return; }
      await save();
      toast(M.backupDone, 'good');
    } catch (e) { toast(M.backupFail); }
  });

  const askRestore = (got: { data: Parameters<typeof applyBackup>[0]; at: number }) =>
    confirm({ title: M.restoreTitle, text: M.restoreText(new Date(got.at).toLocaleString()), ok: M.restoreOk, onOk: () => { applyBackup(got.data, setHabits, setGym); toast(M.backupRestored, 'good'); } });

  const backupNow = () => run(async () => {
    if (!pro) { openPro(M.backupPro); return; }
    try { await save(); toast(M.backupDone, 'good'); } catch (e) { toast(M.backupFail); }
  });

  const restore = () => run(async () => {
    try {
      const got = await download();
      if (!got) { toast(M.backupNone); return; }
      askRestore(got);
    } catch (e) { toast(M.backupFail); }
  });

  const signOut = () => run(async () => {
    await googleOut();
    setPrefs((p) => { delete p.sync; });
  });

  const del = () => confirm({
    title: M.delBackupTitle, text: M.delBackupText, ok: M.delBackupOk, danger: true,
    onOk: () => run(async () => { try { await remove(); toast(M.delBackupDone); } catch (e) { toast(M.backupFail); } }),
  });

  return { busy, sync, signIn, backupNow, restore, signOut, del };
}

// When the app goes to the background: back up if signed in, Pro, something changed and the last backup
// was more than 12 hours ago. Failures are quiet; it simply tries again next time.
export function useAutoBackup() {
  const { prefs, setPrefs, habits, gym, pro } = useStore();
  const latest = useRef({ prefs, habits, gym, pro });
  latest.current = { prefs, habits, gym, pro };
  useEffect(() => {
    const sub = AppState.addEventListener('change', async (s) => {
      if (s !== 'background') return;
      const { prefs: p, habits: h, gym: g, pro: isPro } = latest.current;
      if (!isPro || !p.sync || Date.now() - p.sync.at < SYNC_GAP) return;
      const b = makeBackup(h, g);
      const hash = fingerprint(b);
      if (hash === p.sync.hash) return;
      try {
        await upload(b);
        setPrefs((x) => { if (x.sync) { x.sync.at = Date.now(); x.sync.hash = hash; } });
      } catch (e) {}
    });
    return () => sub.remove();
  }, [setPrefs]);
}
