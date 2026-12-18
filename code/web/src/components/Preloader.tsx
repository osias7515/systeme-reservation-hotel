import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

export function Preloader() {
  const reduce = useReducedMotion();
  const [visible, setVisible] = useState(() => {
    if (typeof sessionStorage === 'undefined') return false;
    if (new URLSearchParams(window.location.search).has('nopreload')) return false;
    return !sessionStorage.getItem('reho.visited');
  });
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!visible) return;
    if (reduce) {
      sessionStorage.setItem('reho.visited', '1');
      setVisible(false);
      return;
    }
    const start = performance.now();
    const duration = 1200;
    let frame = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 2.6);
      setProgress(Math.round(eased * 100));
      if (p < 1) {
        frame = requestAnimationFrame(tick);
      } else {
        sessionStorage.setItem('reho.visited', '1');
        setTimeout(() => setVisible(false), 220);
      }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [visible, reduce]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-night text-paper"
          exit={{ opacity: 0, transition: { duration: 0.5, ease: 'easeInOut' } }}
        >
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="text-center"
          >
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center border border-brass/60 font-display text-xl tracking-[0.15em] text-brass">
              RH
            </div>
            <p className="font-display text-2xl tracking-wide">ReHo</p>
            <p className="mt-2 text-[10px] uppercase tracking-[0.35em] text-paper/45">
              Hôtel boutique
            </p>
          </motion.div>

          <div className="absolute inset-x-[15%] bottom-16 mx-auto max-w-md">
            <div className="h-px w-full bg-paper/15">
              <motion.div
                className="h-px bg-brass"
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="mt-3 flex justify-between text-[10px] uppercase tracking-[0.25em] text-paper/40">
              <span>Bienvenue</span>
              <span>{String(progress).padStart(3, '0')}</span>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
