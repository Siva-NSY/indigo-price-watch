import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, Clock, Plane } from 'lucide-react';
import { StatusBadge } from './StatusBadge';
import { formatDateIST, formatRelativeTime } from '../utils/formatters';

export function RouteCard({ route }) {
  const origin = route.origin || { code: route.originCode, city: route.originCode };
  const destination = route.destination || { code: route.destinationCode, city: route.destinationCode };

  return (
    <Link
      to={`/routes/${route._id}`}
      className="group block rounded-xl border border-slate-200 bg-white p-5 transition hover:border-blue-500/50 hover:shadow-md dark:border-slate-800 dark:bg-slate-900/80 dark:hover:border-blue-500/40"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono-num text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              {origin.code}
            </span>
            <ArrowRight className="h-4 w-4 text-blue-500 transition-transform group-hover:translate-x-0.5" />
            <span className="font-mono-num text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              {destination.code}
            </span>
          </div>
          <p className="mt-0.5 text-sm font-medium text-slate-600 dark:text-slate-300">
            {origin.city} → {destination.city}
          </p>
        </div>
        <StatusBadge status={route.status} />
      </div>

      <div className="mt-5 grid grid-cols-3 gap-3 border-t border-slate-100 pt-4 text-xs dark:border-slate-800">
        <div>
          <div className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
            <Plane className="h-3.5 w-3.5" />
            <span>Flights</span>
          </div>
          <div className="font-mono-num mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
            {route.discoveredFlightsCount ?? 0}
          </div>
        </div>

        <div>
          <div className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
            <Calendar className="h-3.5 w-3.5" />
            <span>Tracking Since</span>
          </div>
          <div className="mt-1 text-sm font-medium text-slate-900 dark:text-slate-100">
            {formatDateIST(route.trackingStartedAt || route.createdAt, {
              day: 'numeric',
              month: 'short',
            })}
          </div>
        </div>

        <div>
          <div className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
            <Clock className="h-3.5 w-3.5" />
            <span>Last Sync</span>
          </div>
          <div className="mt-1 text-sm font-medium text-slate-900 dark:text-slate-100">
            {route.lastSuccessfulCollectionAt
              ? formatRelativeTime(route.lastSuccessfulCollectionAt)
              : 'Queued'}
          </div>
        </div>
      </div>
    </Link>
  );
}
