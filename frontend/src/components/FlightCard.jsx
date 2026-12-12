import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Plane, TrendingDown, TrendingUp } from 'lucide-react';
import {
  formatDateIST,
  formatDeltaPercent,
  formatDuration,
  formatINR,
  formatRelativeTime,
} from '../utils/formatters';
import { StatusBadge } from './StatusBadge';

export function FlightCard({ flight }) {
  const summary = flight.fareSummary || {};
  const hasPrice = summary.latestPrice !== null && summary.latestPrice !== undefined;
  const pct = summary.percentageChange ?? 0;

  return (
    <Link
      to={`/flights/${flight._id}`}
      className="group block rounded-xl border border-slate-200 bg-white p-5 transition hover:border-blue-500/50 hover:shadow-md dark:border-slate-800 dark:bg-slate-900/80 dark:hover:border-blue-500/40"
    >
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        {/* Flight Identity */}
        <div className="min-w-[180px]">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600/10 text-blue-600 dark:text-blue-400">
              <Plane className="h-4 w-4" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono-num text-sm font-bold text-slate-900 dark:text-white">
                  {flight.flightNumber}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {flight.airlineName || 'IndiGo'}
                </span>
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {formatDateIST(flight.travelDate)}
              </div>
            </div>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <StatusBadge status={flight.currentAvailabilityStatus} />
            <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {summary.fareType || 'Saver'}
            </span>
          </div>
        </div>

        {/* Schedule & Stops */}
        <div className="flex flex-1 items-center gap-4">
          <div className="text-left">
            <div className="font-mono-num text-lg font-bold text-slate-900 dark:text-white">
              {flight.departureTime}
            </div>
            <div className="font-mono-num text-xs font-medium text-slate-500 dark:text-slate-400">
              {flight.originCode}
            </div>
          </div>

          <div className="flex flex-1 flex-col items-center px-2">
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {formatDuration(flight.durationMinutes)}
            </div>
            <div className="my-1.5 flex w-full items-center">
              <div className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
              <ArrowRight className="mx-1 h-3.5 w-3.5 text-blue-500" />
              <div className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
            </div>
            <div className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
              {flight.stops === 0
                ? 'Nonstop'
                : `${flight.stops} stop${flight.stops > 1 ? 's' : ''}${
                    flight.segments?.length > 1 ? ` via ${flight.segments[0].destinationCode}` : ''
                  }`}
            </div>
          </div>

          <div className="text-right">
            <div className="font-mono-num text-lg font-bold text-slate-900 dark:text-white">
              {flight.arrivalTime}
            </div>
            <div className="font-mono-num text-xs font-medium text-slate-500 dark:text-slate-400">
              {flight.destinationCode}
            </div>
          </div>
        </div>

        {/* Observed Price & Range */}
        <div className="flex items-center justify-between gap-6 border-t border-slate-100 pt-3 dark:border-slate-800 lg:border-t-0 lg:border-l lg:pl-6 lg:pt-0">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Observed Fare
            </div>
            <div className="font-mono-num text-xl font-bold text-slate-900 dark:text-white">
              {hasPrice ? formatINR(summary.latestPrice) : 'Pending'}
            </div>
            {summary.observationCount > 1 && (
              <div
                className={`mt-0.5 inline-flex items-center gap-1 text-xs font-medium ${
                  pct < 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : pct > 0
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {pct < 0 ? (
                  <TrendingDown className="h-3.5 w-3.5" />
                ) : pct > 0 ? (
                  <TrendingUp className="h-3.5 w-3.5" />
                ) : null}
                {formatDeltaPercent(pct)}
              </div>
            )}
          </div>

          <div className="text-right text-xs text-slate-500 dark:text-slate-400">
            <div>
              Low:{' '}
              <span className="font-mono-num font-semibold text-emerald-600 dark:text-emerald-400">
                {formatINR(summary.lowestPrice)}
              </span>
            </div>
            <div className="mt-0.5">
              High:{' '}
              <span className="font-mono-num font-semibold text-rose-600 dark:text-rose-400">
                {formatINR(summary.highestPrice)}
              </span>
            </div>
            <div className="mt-1 flex items-center justify-end gap-1 text-[11px]">
              <Clock className="h-3 w-3" />
              {summary.lastObservedAt ? formatRelativeTime(summary.lastObservedAt) : 'Queued'}
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}
