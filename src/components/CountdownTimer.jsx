import { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';

export default function CountdownTimer({ urgency, funnelId = 'preview', accentColor = '#f59e0b' }) {
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    if (!urgency?.timerEnabled) return;

    const computeRemaining = () => {
      if (urgency.timerMode === 'fixed' && urgency.timerEndDate) {
        const diff = Math.floor((new Date(urgency.timerEndDate).getTime() - Date.now()) / 1000);
        return Math.max(0, diff);
      }
      // Evergreen per-visitor timer stored in localStorage
      const minutes = Math.max(1, Number(urgency.timerMinutes) || 15);
      const storageKey = `funnel_timer_${funnelId}_${minutes}`;
      let deadline = Number(localStorage.getItem(storageKey));
      if (!deadline || deadline < Date.now()) {
        deadline = Date.now() + minutes * 60 * 1000;
        localStorage.setItem(storageKey, String(deadline));
      }
      return Math.max(0, Math.floor((deadline - Date.now()) / 1000));
    };

    setSecondsLeft(computeRemaining());
    const interval = setInterval(() => {
      setSecondsLeft(computeRemaining());
    }, 1000);
    return () => clearInterval(interval);
  }, [urgency?.timerEnabled, urgency?.timerMode, urgency?.timerMinutes, urgency?.timerEndDate, funnelId]);

  if (!urgency?.timerEnabled) return null;

  const days = Math.floor(secondsLeft / 86400);
  const hours = Math.floor((secondsLeft % 86400) / 3600);
  const mins = Math.floor((secondsLeft % 3600) / 60);
  const secs = secondsLeft % 60;

  const pad = (n) => String(n).padStart(2, '0');

  return (
    <div
      className="rounded-xl px-4 py-3 text-center border shadow-sm"
      style={{
        backgroundColor: `${accentColor}15`,
        borderColor: `${accentColor}50`,
      }}
    >
      <div className="flex items-center justify-center gap-1.5 text-xs sm:text-sm font-extrabold text-slate-800 mb-2.5 text-center">
        <Clock className="w-4 h-4 text-amber-600 animate-pulse shrink-0" />
        <span>{urgency.timerLabel || '¡La oferta termina en:'}</span>
      </div>
      <div className="flex items-center justify-center gap-2">
        {days > 0 && (
          <TimeBox value={pad(days)} label="Días" />
        )}
        <TimeBox value={pad(hours)} label="Horas" />
        <span className="font-black text-lg text-slate-700">:</span>
        <TimeBox value={pad(mins)} label="Min" />
        <span className="font-black text-lg text-slate-700">:</span>
        <TimeBox value={pad(secs)} label="Seg" />
      </div>
    </div>
  );
}

function TimeBox({ value, label }) {
  return (
    <div className="bg-slate-900 text-white rounded-lg px-2.5 py-1.5 min-w-[46px] shadow">
      <div className="text-lg sm:text-xl font-black leading-none tabular-nums">{value}</div>
      <div className="text-[10px] uppercase tracking-wider text-slate-300 mt-0.5">{label}</div>
    </div>
  );
}
