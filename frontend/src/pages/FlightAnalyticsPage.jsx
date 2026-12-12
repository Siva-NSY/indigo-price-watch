import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Clock,
  Info,
  Plane,
  TrendingDown,
  TrendingUp,
  AlertCircle,
} from 'lucide-react';
import { api } from '../services/api';
import { PriceHistoryChart } from '../charts/PriceHistoryChart';
import { TimeRangeSelector } from '../components/TimeRangeSelector';
import { DataSourceBadge, StatusBadge } from '../components/StatusBadge';
import {
  formatDateIST,
  formatDateTimeIST,
  formatDeltaPercent,
  formatDuration,
  formatINR,
} from '../utils/formatters';

export function FlightAnalyticsPage() {
  const { id } = useParams();
  const [flight, setFlight] = useState(null);
  const [route, setRoute] = useState(null);
  const [observations, setObservations] = useState([]);
  const [periodStats, setPeriodStats] = useState(null);
  const [allTimeStats, setAllTimeStats] = useState(null);
  const [appliedWindow, setAppliedWindow] = useState(null);

  const [selectedRange, setSelectedRange] = useState('1M');
  const [showCustom, setShowCustom] = useState(false);
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');

  const [loadingFlight, setLoadingFlight] = useState(true);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    setLoadingFlight(true);
    setError(null);
    api
      .getFlightById(id)
      .then((res) => {
        if (!active) return;
        setFlight(res.data.flight);
        setRoute(res.data.route);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || 'Could not load flight details.');
      })
      .finally(() => {
        if (active) setLoadingFlight(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    let active = true;
    setLoadingHistory(true);
    const params = showCustom
      ? { range: 'ALL', from: customFrom || undefined, to: customTo || undefined }
      : { range: selectedRange };

    api
      .getFlightHistory(id, params)
      .then((res) => {
        if (!active) return;
        setObservations(res.data.observations || []);
        setPeriodStats(res.data.periodStats || null);
        setAllTimeStats(res.data.allTimeStats || null);
        setAppliedWindow(res.data.appliedWindow || null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || 'Failed to fetch price history.');
      })
      .finally(() => {
        if (active) setLoadingHistory(false);
      });

    return () => {
      active = false;
    };
  }, [id, selectedRange, showCustom, customFrom, customTo]);

  if (error && !flight) {
    return (
      <div className="space-y-4">
        <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-blue-500 hover:underline">
          <ArrowLeft className="h-4 w-4" /> Back to Tracked Routes
        </Link>
        <div className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-5 text-sm text-rose-500">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      </div>
    );
  }

  const stats = periodStats || allTimeStats || flight?.fareSummary || {};
  const deltaAbs = stats.absoluteChange ?? 0;
  const deltaPct = stats.percentageChange ?? 0;

  return (
    <div className="space-y-6">
      {/* Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={route ? `/routes/${route._id}` : '/'}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-blue-500 dark:text-slate-400"
        >
          <ArrowLeft className="h-4 w-4" />
          {route ? `Back to ${route.originCode} → ${route.destinationCode}` : 'Back to Routes'}
        </Link>

        {flight?.sourceType && <DataSourceBadge mode={flight.sourceType} />}
      </div>

      {/* Flight Header */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900/70">
        {loadingFlight || !flight ? (
          <div className="h-28 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />
        ) : (
          <div className="space-y-5">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600/10 text-blue-600 dark:text-blue-400">
                    <Plane className="h-4 w-4" />
                  </span>
                  <h1 className="font-mono-num text-2xl font-bold text-slate-900 dark:text-white">
                    {flight.flightNumber}
                  </h1>
                  <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
                    {flight.airlineName}
                  </span>
                  <StatusBadge status={flight.currentAvailabilityStatus} />
                </div>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
                  {route?.origin?.city || flight.originCode} ({flight.originCode})
                  <ArrowRight className="mx-1.5 inline h-4 w-4 text-blue-500" />
                  {route?.destination?.city || flight.destinationCode} ({flight.destinationCode})
                  <span className="mx-2 text-slate-400">•</span>
                  Travel Date: <span className="font-semibold">{formatDateIST(flight.travelDate)}</span>
                </p>
              </div>

              <div className="text-left sm:text-right">
                <div className="font-mono-num text-xl font-bold text-slate-900 dark:text-white">
                  {flight.departureTime} → {flight.arrivalTime}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {formatDuration(flight.durationMinutes)} •{' '}
                  {flight.stops === 0 ? 'Nonstop' : `${flight.stops} stop`}
                </div>
              </div>
            </div>

            {/* Segment Breakdown for Connecting Flights */}
            {flight.segments && flight.segments.length > 1 && (
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950/50">
                <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Itinerary Segments
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {flight.segments.map((seg) => (
                    <div
                      key={`${seg.segmentOrder}-${seg.flightNumber}`}
                      className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-900"
                    >
                      <div>
                        <span className="font-mono-num font-bold text-blue-600 dark:text-blue-400">
                          {seg.flightNumber}
                        </span>{' '}
                        <span className="text-slate-700 dark:text-slate-200">
                          {seg.originCode} → {seg.destinationCode}
                        </span>
                      </div>
                      <div className="font-mono-num text-slate-500 dark:text-slate-400">
                        {seg.departureTime}–{seg.arrivalTime} ({formatDuration(seg.durationMinutes)})
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Summary KPI Cards (reflect selected time range) */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
          <div className="text-xs text-slate-500 dark:text-slate-400">Latest Observed Fare</div>
          <div className="font-mono-num mt-1 text-xl font-bold text-slate-900 dark:text-white">
            {formatINR(stats.latestPrice)}
          </div>
          <div className="mt-1 text-[11px] text-slate-400">Not a live checkout quote</div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
          <div className="text-xs text-slate-500 dark:text-slate-400">Lowest in Period</div>
          <div className="font-mono-num mt-1 text-xl font-bold text-emerald-600 dark:text-emerald-400">
            {formatINR(stats.lowestPrice)}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
          <div className="text-xs text-slate-500 dark:text-slate-400">Highest in Period</div>
          <div className="font-mono-num mt-1 text-xl font-bold text-rose-600 dark:text-rose-400">
            {formatINR(stats.highestPrice)}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
          <div className="text-xs text-slate-500 dark:text-slate-400">First Recorded Fare</div>
          <div className="font-mono-num mt-1 text-xl font-bold text-slate-900 dark:text-white">
            {formatINR(stats.initialPrice)}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
          <div className="text-xs text-slate-500 dark:text-slate-400">Price Change</div>
          <div
            className={`font-mono-num mt-1 flex items-center gap-1 text-lg font-bold ${
              deltaAbs < 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : deltaAbs > 0
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {deltaAbs < 0 ? (
              <TrendingDown className="h-4 w-4" />
            ) : deltaAbs > 0 ? (
              <TrendingUp className="h-4 w-4" />
            ) : null}
            {formatDeltaPercent(deltaPct)}
          </div>
          <div className="font-mono-num text-[11px] text-slate-500 dark:text-slate-400">
            {deltaAbs > 0 ? '+' : ''}
            {formatINR(deltaAbs)}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
          <div className="text-xs text-slate-500 dark:text-slate-400">Observations</div>
          <div className="font-mono-num mt-1 text-xl font-bold text-slate-900 dark:text-white">
            {stats.observationCount ?? 0}
          </div>
          <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            {allTimeStats?.firstObservedAt
              ? `Since ${formatDateIST(allTimeStats.firstObservedAt, { day: 'numeric', month: 'short' })}`
              : 'No data yet'}
          </div>
        </div>
      </section>

      {/* Historical Price Chart + Mandatory Time Range Selector */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900/70">
        <div className="mb-5 flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800 lg:flex-row lg:items-center">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Historical Price Trajectory (INR)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {appliedWindow?.from
                ? `Window: ${formatDateIST(appliedWindow.from)} → ${formatDateIST(appliedWindow.to)}`
                : 'Showing entire recorded tracking history'}
              {' • '}
              {observations.length} observation{observations.length === 1 ? '' : 's'} plotted
            </p>
          </div>

          <TimeRangeSelector
            selectedRange={selectedRange}
            onSelectRange={(rangeKey) => {
              setShowCustom(false);
              setSelectedRange(rangeKey);
            }}
            showCustom={showCustom}
            onToggleCustom={() => setShowCustom((prev) => !prev)}
            customFrom={customFrom}
            customTo={customTo}
            onCustomChange={(fromVal, toVal) => {
              setCustomFrom(fromVal);
              setCustomTo(toVal);
            }}
          />
        </div>

        <PriceHistoryChart
          observations={observations}
          loading={loadingHistory}
          periodStats={periodStats}
        />

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <div className="flex items-center gap-1.5">
            <Info className="h-3.5 w-3.5 text-blue-500" />
            <span>
              Comparing equivalent {stats.fareType || 'Saver'} fare ({stats.passengerCount || 1} adult, INR, taxes included).
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              First tracked: {formatDateIST(allTimeStats?.firstObservedAt || flight?.firstDiscoveredAt)}
            </span>
            <span className="flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              Last updated: {formatDateTimeIST(allTimeStats?.lastObservedAt)}
            </span>
          </div>
        </div>
      </section>

      {/* Chronological Observation Log */}
      {observations.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900/70">
          <h3 className="mb-3 text-sm font-semibold text-slate-900 dark:text-white">
            Immutable Observation Ledger ({observations.length})
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="py-2 pr-4 font-medium">Observation Date (IST)</th>
                  <th className="py-2 pr-4 font-medium">Recorded Fare</th>
                  <th className="py-2 pr-4 font-medium">Fare Category</th>
                  <th className="py-2 pr-4 font-medium">Recorded At</th>
                  <th className="py-2 font-medium">Data Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {[...observations].reverse().map((obs) => (
                  <tr key={obs._id}>
                    <td className="py-2.5 pr-4 font-medium text-slate-900 dark:text-slate-100">
                      {formatDateIST(obs.observationDate)}
                    </td>
                    <td className="font-mono-num py-2.5 pr-4 font-semibold text-slate-900 dark:text-white">
                      {formatINR(obs.price)}
                    </td>
                    <td className="py-2.5 pr-4 text-slate-600 dark:text-slate-300">
                      {obs.fareType}
                    </td>
                    <td className="py-2.5 pr-4 text-slate-500 dark:text-slate-400">
                      {formatDateTimeIST(obs.recordedAt)}
                    </td>
                    <td className="py-2.5 text-slate-500 dark:text-slate-400">
                      {obs.source === 'INDIGO_PARTNER_API' ? 'Partner API' : 'Mock Dev Feed'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
