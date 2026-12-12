import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Calendar,
  Clock,
  Filter,
  Plane,
  Search,
  AlertCircle,
} from 'lucide-react';
import { api } from '../services/api';
import { FlightCard } from '../components/FlightCard';
import { StatusBadge } from '../components/StatusBadge';
import {
  formatDateIST,
  formatDateTimeIST,
  formatINR,
  formatShortDateIST,
} from '../utils/formatters';

export function RouteDashboardPage() {
  const { id } = useParams();
  const [route, setRoute] = useState(null);
  const [flights, setFlights] = useState([]);
  const [upcomingDates, setUpcomingDates] = useState([]);
  const [selectedDate, setSelectedDate] = useState('');
  const [stops, setStops] = useState('all');
  const [sortBy, setSortBy] = useState('travelDate');
  const [sortOrder, setSortOrder] = useState('asc');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadRouteFlights = async (overrides = {}) => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getRouteFlights(id, {
        travelDate: overrides.travelDate !== undefined ? overrides.travelDate : selectedDate,
        stops: overrides.stops || stops,
        sortBy: overrides.sortBy || sortBy,
        sortOrder: overrides.sortOrder || sortOrder,
        search: overrides.search !== undefined ? overrides.search : search,
        limit: 100,
      });
      setRoute(res.data.route);
      setFlights(res.data.flights || []);
      setUpcomingDates(res.data.upcomingDates || []);
    } catch (err) {
      setError(err.message || 'Failed to load route dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      loadRouteFlights();
    }, 150);
    return () => clearTimeout(timer);
  }, [id, selectedDate, stops, sortBy, sortOrder, search]);

  if (error && !route) {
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

  return (
    <div className="space-y-6">
      {/* Breadcrumb & Route Analytics CTA */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-blue-500 dark:text-slate-400"
        >
          <ArrowLeft className="h-4 w-4" /> All Tracked Routes
        </Link>

        <Link
          to={`/routes/${id}/analytics`}
          className="inline-flex items-center gap-2 rounded-lg border border-blue-500/30 bg-blue-500/10 px-3.5 py-2 text-xs font-semibold text-blue-600 transition hover:bg-blue-500/20 dark:text-blue-400"
        >
          <BarChart3 className="h-4 w-4" />
          Route Fare Trends &amp; Analytics
        </Link>
      </div>

      {/* Route Header Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900/70">
        {!route ? (
          <div className="h-24 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />
        ) : (
          <>
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                    {route.origin?.city} ({route.originCode})
                    <ArrowRight className="mx-2 inline h-5 w-5 text-blue-500" />
                    {route.destination?.city} ({route.destinationCode})
                  </h1>
                  <StatusBadge status={route.status} />
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {route.origin?.name} → {route.destination?.name}
                </p>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3 border-t border-slate-100 pt-5 dark:border-slate-800 sm:grid-cols-4">
              <div className="rounded-lg bg-slate-50 px-3.5 py-2.5 dark:bg-slate-950/50">
                <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <Calendar className="h-3.5 w-3.5" /> Tracking Started
                </div>
                <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                  {formatDateIST(route.trackingStartedAt || route.createdAt)}
                </div>
              </div>

              <div className="rounded-lg bg-slate-50 px-3.5 py-2.5 dark:bg-slate-950/50">
                <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <Clock className="h-3.5 w-3.5" /> Last Collection
                </div>
                <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                  {formatDateTimeIST(route.lastSuccessfulCollectionAt)}
                </div>
              </div>

              <div className="rounded-lg bg-slate-50 px-3.5 py-2.5 dark:bg-slate-950/50">
                <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <Calendar className="h-3.5 w-3.5" /> Upcoming Travel Dates
                </div>
                <div className="font-mono-num mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                  {upcomingDates.length || route.discoveredDatesCount || 0}
                </div>
              </div>

              <div className="rounded-lg bg-slate-50 px-3.5 py-2.5 dark:bg-slate-950/50">
                <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <Plane className="h-3.5 w-3.5" /> Discovered Flights
                </div>
                <div className="font-mono-num mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                  {route.discoveredFlightsCount ?? flights.length}
                </div>
              </div>
            </div>
          </>
        )}
      </section>

      {/* Upcoming Travel Date Strip */}
      {upcomingDates.length > 0 && (
        <section>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Upcoming Bookable Dates ({upcomingDates.length})
            </h2>
            {selectedDate && (
              <button
                type="button"
                onClick={() => setSelectedDate('')}
                className="text-xs font-medium text-blue-500 hover:underline"
              >
                Show all dates
              </button>
            )}
          </div>
          <div className="flex gap-2 overflow-x-auto pb-2">
            <button
              type="button"
              onClick={() => setSelectedDate('')}
              className={`shrink-0 rounded-xl border px-3.5 py-2 text-left transition ${
                selectedDate === ''
                  ? 'border-blue-500 bg-blue-600 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-blue-500/40 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              <div className="text-xs font-semibold">All Dates</div>
              <div className="text-[11px] opacity-80">{upcomingDates.length} days</div>
            </button>

            {upcomingDates.map((d) => {
              const active = selectedDate === d.travelDate;
              return (
                <button
                  key={d.travelDate}
                  type="button"
                  onClick={() => setSelectedDate(d.travelDate)}
                  className={`shrink-0 rounded-xl border px-3.5 py-2 text-left transition ${
                    active
                      ? 'border-blue-500 bg-blue-600 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-blue-500/40 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  <div className="text-xs font-semibold">{formatShortDateIST(d.travelDate)}</div>
                  <div className="font-mono-num text-[11px] opacity-85">
                    {d.minPrice ? `from ${formatINR(d.minPrice)}` : `${d.flightCount} flights`}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Filter & Sort Controls */}
      <section className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/60 md:flex-row md:items-center md:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by flight number (e.g. 6E2134) or via airport..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <Filter className="h-3.5 w-3.5" />
          </div>
          <select
            value={stops}
            onChange={(e) => setStops(e.target.value)}
            aria-label="Filter by stops"
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
          >
            <option value="all">All Flights</option>
            <option value="nonstop">Nonstop Only</option>
            <option value="connecting">Connecting Only</option>
          </select>

          <select
            value={`${sortBy}:${sortOrder}`}
            onChange={(e) => {
              const [field, ord] = e.target.value.split(':');
              setSortBy(field);
              setSortOrder(ord);
            }}
            aria-label="Sort flights"
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
          >
            <option value="travelDate:asc">Travel Date (Earliest)</option>
            <option value="price:asc">Price (Lowest First)</option>
            <option value="price:desc">Price (Highest First)</option>
            <option value="departureTime:asc">Departure Time</option>
            <option value="duration:asc">Duration (Shortest)</option>
          </select>
        </div>
      </section>

      {/* Flight List */}
      <section className="space-y-3">
        {loading ? (
          [1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/60"
            />
          ))
        ) : flights.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white/50 p-10 text-center dark:border-slate-800 dark:bg-slate-900/30">
            <Plane className="mx-auto h-8 w-8 text-slate-400" />
            <h3 className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">
              No flight instances discovered yet
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              If you just added this route, the background discovery worker is scanning upcoming dates now. Refresh shortly.
            </p>
          </div>
        ) : (
          flights.map((flight) => <FlightCard key={flight._id} flight={flight} />)
        )}
      </section>
    </div>
  );
}
