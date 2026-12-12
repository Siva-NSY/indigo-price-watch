import { PlaneTakeoff, Radio, PauseCircle, AlertTriangle, CheckCircle2 } from 'lucide-react';

export function StatusBadge({ status }) {
  const normalized = (status || 'active').toLowerCase();
  const styles = {
    active: {
      bg: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25',
      icon: Radio,
      label: 'Tracking Active',
    },
    paused: {
      bg: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25',
      icon: PauseCircle,
      label: 'Paused',
    },
    error: {
      bg: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/25',
      icon: AlertTriangle,
      label: 'Collection Issue',
    },
    available: {
      bg: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25',
      icon: CheckCircle2,
      label: 'Available',
    },
    unavailable: {
      bg: 'bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/25',
      icon: PauseCircle,
      label: 'Unavailable',
    },
    departed: {
      bg: 'bg-slate-500/10 text-slate-500 dark:text-slate-400 border-slate-500/25',
      icon: PlaneTakeoff,
      label: 'Departed',
    },
  };

  const cfg = styles[normalized] || styles.active;
  const Icon = cfg.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${cfg.bg}`}
    >
      <Icon className="h-3 w-3" />
      {cfg.label}
    </span>
  );
}

export function DataSourceBadge({ mode }) {
  const isLive = mode === 'INDIGO_PARTNER_API';
  return (
    <span
      title={
        isLive
          ? 'Connected to authorized IndiGo partner/NDC feed'
          : 'Development simulation feed — does not scrape live consumer site'
      }
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
        isLive
          ? 'border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400'
          : 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${isLive ? 'bg-blue-500' : 'bg-amber-500'}`}
      />
      {isLive ? 'Authorized Partner Feed' : 'Simulated Dev Feed (Mock)'}
    </span>
  );
}
