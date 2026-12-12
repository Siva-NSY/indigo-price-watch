import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowLeft, ArrowRight, Award, BarChart3, Plane, AlertCircle } from 'lucide-react';
import { api } from '../services/api';
import { formatDateIST, formatDeltaPercent, formatDuration, formatINR, formatShortDateIST } from '../utils/formatters';

export function RouteAnalyticsPage() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getRouteAnalytics(id)
      .then((res) => {
        if (active) setData(res.data);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load route analytics');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return <div className="h-64 animate-pulse rounded-2xl bg-white dark:bg-slate-900" />;
  }

  if (error || !data) {
    return (
      <div className="space-y-4">
        <Link to={`/routes/${id}`} className="inline-flex items-center gap-1.5 text-sm text-blue-500">
          <ArrowLeft className="h-4 w-4" /> Back to Route Dashboard
        </Link>
        <div className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-500">
          <AlertCircle className="h-4 w-4" /> {error || 'No data found'}
        </div>
      </div>
    );
  }

  const { route, cheapestFlight, averageObservedPrice, highestFlight, dateTrends, distribution, flightComparisons } =
    data;

  const trendChartData = (dateTrends || []).map((d) => ({
    ...d,
    dateLabel: formatShortDateIST(d.travelDate),
  }));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link
          to={`/routes/${id}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-blue-500 dark:text-slate-400"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Route Dashboard
        </Link>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900/70">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-500">
          <BarChart3 className="h-4 w-4" />
          Route Fare Analytics
        </div>
        <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
          {route.origin?.city} ({route.originCode})
          <ArrowRight className="mx-2 inline h-5 w-5 text-blue-500" />
          {route.destination?.city} ({route.destinationCode})
        </h1>

        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-4">
            <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
              <Award className="h-4 w-4" /> Cheapest Currently Observed
            </div>
            {cheapestFlight ? (
              <Link to={`/flights/${cheapestFlight._id}`} className="mt-2 block group">
                <div className="font-mono-num text-2xl font-bold text-slate-900 dark:text-white group-hover:text-blue-500">
                  {formatINR(cheapestFlight.fareSummary?.latestPrice)}
                </div>
                <div className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                  {cheapestFlight.flightNumber} • {formatDateIST(cheapestFlight.travelDate)} (
                  {cheapestFlight.departureTime})
                </div>
              </Link>
            ) : (
              <div className="mt-2 text-sm text-slate-500">No observations yet</div>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/50">
            <div className="text-xs text-slate-500 dark:text-slate-400">Average Observed Fare</div>
            <div className="font-mono-num mt-2 text-2xl font-bold text-slate-900 dark:text-white">
              {formatINR(averageObservedPrice)}
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Across {data.totalPricedFlights} upcoming flights
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/50">
            <div className="text-xs text-slate-500 dark:text-slate-400">Highest Observed Fare</div>
            <div className="font-mono-num mt-2 text-2xl font-bold text-rose-600 dark:text-rose-400">
              {formatINR(highestFlight?.fareSummary?.latestPrice)}
            </div>
            {highestFlight && (
              <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {highestFlight.flightNumber} • {formatDateIST(highestFlight.travelDate)}
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Fare Trend Across Upcoming Travel Dates */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900/70">
          <h2 className="mb-1 text-base font-semibold text-slate-900 dark:text-white">
            Fare Trend Across Travel Dates
          </h2>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Lowest vs average observed fare per upcoming departure date
          </p>

          {trendChartData.length === 0 ? (
            <div className="flex h-64 items-center justify-center text-xs text-slate-500">
              No travel date observations recorded yet.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                  <XAxis dataKey="dateLabel" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                  <YAxis
                    tickFormatter={(v) => `₹${Math.round(v).toLocaleString('en-IN')}`}
                    tick={{ fontSize: 11, fill: '#94a3b8' }}
                    width={68}
                  />
                  <Tooltip
                    formatter={(value) => formatINR(value)}
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderColor: '#334155',
                      borderRadius: '0.75rem',
                      fontSize: '12px',
                    }}
                  />
                  <Line type="monotone" dataKey="minPrice" name="Lowest Fare" stroke="#10b981" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="avgPrice" name="Average Fare" stroke="#3b82f6" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        {/* Price Distribution */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900/70">
          <h2 className="mb-1 text-base font-semibold text-slate-900 dark:text-white">
            Price Distribution
          </h2>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Count of upcoming flight instances across observed INR fare buckets
          </p>

          {(!distribution || distribution.length === 0) ? (
            <div className="flex h-64 items-center justify-center text-xs text-slate-500">
              No distribution data available yet.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={distribution}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                  <XAxis dataKey="rangeLabel" tick={{ fontSize: 10, fill: '#94a3b8' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderColor: '#334155',
                      borderRadius: '0.75rem',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" name="Flights" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>

      {/* Flight Comparison Table */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900/70">
        <h2 className="mb-3 flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-white">
          <Plane className="h-4 w-4 text-blue-500" />
          Lowest Observed Upcoming Flights Comparison
        </h2>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="py-2 pr-4 font-medium">Flight</th>
                <th className="py-2 pr-4 font-medium">Travel Date</th>
                <th className="py-2 pr-4 font-medium">Timing</th>
                <th className="py-2 pr-4 font-medium">Duration</th>
                <th className="py-2 pr-4 font-medium">Latest Fare</th>
                <th className="py-2 pr-4 font-medium">Lowest</th>
                <th className="py-2 pr-4 font-medium">Change</th>
                <th className="py-2 font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {(flightComparisons || []).map((f) => (
                <tr key={f._id}>
                  <td className="font-mono-num py-2.5 pr-4 font-semibold text-slate-900 dark:text-white">
                    {f.flightNumber}
                  </td>
                  <td className="py-2.5 pr-4">{formatDateIST(f.travelDate)}</td>
                  <td className="font-mono-num py-2.5 pr-4">
                    {f.departureTime} → {f.arrivalTime}
                  </td>
                  <td className="py-2.5 pr-4">
                    {formatDuration(f.durationMinutes)} ({f.stops === 0 ? 'Nonstop' : `${f.stops} stop`})
                  </td>
                  <td className="font-mono-num py-2.5 pr-4 font-bold text-slate-900 dark:text-white">
                    {formatINR(f.latestPrice)}
                  </td>
                  <td className="font-mono-num py-2.5 pr-4 text-emerald-600 dark:text-emerald-400">
                    {formatINR(f.lowestPrice)}
                  </td>
                  <td className="font-mono-num py-2.5 pr-4">{formatDeltaPercent(f.percentageChange)}</td>
                  <td className="py-2.5">
                    <Link
                      to={`/flights/${f._id}`}
                      className="font-semibold text-blue-600 hover:underline dark:text-blue-400"
                    >
                      View History
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
