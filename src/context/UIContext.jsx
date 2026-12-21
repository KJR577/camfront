import { createContext, useCallback, useContext, useState } from 'react';
import { Toaster, toast as sonner } from 'sonner';
import { AnimatePresence, motion } from 'framer-motion';

const Ctx = createContext(null);
export const useUI = () => useContext(Ctx);
const toast = { success: (t) => sonner.success(t), error: (t) => sonner.error(t), info: (t) => sonner(t) };

export function UIProvider({ children }) {
  const [dlg, setDlg] = useState(null);
  const confirm = useCallback((message, { confirmText = 'Confirm', danger = false } = {}) => new Promise((resolve) => setDlg({ message, confirmText, danger, resolve })), []);
  const close = (v) => { dlg.resolve(v); setDlg(null); };
  return (
    <Ctx.Provider value={{ toast, confirm }}>
      {children}
      <Toaster richColors closeButton position="top-right" />
      <AnimatePresence>
        {dlg && (
          <motion.div className="fixed inset-0 z-[90] grid place-items-center bg-slate-900/50 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div role="alertdialog" aria-modal="true" className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl" initial={{ scale: 0.95, y: 10 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95 }}>
              <p className="text-sm text-slate-700">{dlg.message}</p>
              <div className="mt-5 flex justify-end gap-2"><button className="btn-secondary" onClick={() => close(false)}>Cancel</button><button autoFocus className={dlg.danger ? 'btn-danger' : 'btn-primary'} onClick={() => close(true)}>{dlg.confirmText}</button></div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </Ctx.Provider>
  );
}
