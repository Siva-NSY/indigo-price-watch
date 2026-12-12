import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  Database,
  Plane,
  Plus,
  Search,
  Sparkles,
  AlertCircle,
} from 'lucide-react';
import { api } from '../services/api';
import { RouteCard } from '../components/RouteCard';
import { AddRouteModal } from '../components/AddRouteModal';

export function HomePage({ onHealthLoaded }) {
  const navigate = useNavigate();
  const [routes, setRoutes] = useState([]);
  const [stats, setStats] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const loadRoutes = async () => {
    setLoading(true);
    setError(null);
    try {
      const [routesRes, healthRes] = await Promise.all([
        api.getRoutes(1, 50),
        api.getHealth().catch(() => null),
      ]);
      setRoutes(routesRes.data?.routes || []);
      setStats(routesRes.data?.summary || null);
      if (healthRes?.data?.providerMode && onHealthLoaded) {
        onHealthLoaded(healthRes.data.providerMode);
      }
    } catch (err) {
      setError(err.message || 'Could not reach the price-tracking backend.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRoutes();
  }, []);

  useEffect(() => {
    const trimmed = searchQuery.trim();
    const timer = setTimeout(async () => {
      if (!trimmed) {
        if (!loading) {
          try {
            const res = await api.getRoutes(1, 50);
            setRoutes(res.data?.routes || []);
          } catch {
            // Keep existing state if transient
          }
        }
        return;
      }

      setSearching(true);
      try {
        const res = await api.searchRoutes(trimmed);
        setRoutes(res.data?.routes || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setSearching(false);
      }
    }, 220);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleRouteReady = (route) => {
    if (route?._id) {
      navigate(`/routes/${route._id}`);
    } else {
      loadRoutes();
    }
  };

  return (
    <div className="space-y-8">
      {/* Hero / Search & Add */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900/70 sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-blue-500/20 bg-blue-500/10 px-3 py-1 text-xs font-medium text-blue-600 dark:text-blue-400">
              <Sparkles className="h-3.5 w-3.5" />
              Automated IndiGo Fare Observation Engine
            </div>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              Track how IndiGo flight prices evolve across every upcoming travel date.
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Search community-tracked corridors or add any IndiGo origin and destination. Once added, background workers monitor every bookable flight daily and preserve immutable INR price histories.
            </p>
          </div>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setIsAddModalOpen(true)}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-500 sm:w-auto"
            >
              <Plus className="h-4 w-4" />
              Add Route to Track
            </button>
          </div>
        </div>

        {/* Route Search Bar */}
        <div className="mt-6">
          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tracked routes by city, airport code, or pair (e.g. Hyderabad, PAT, Hyderabad to Patna)..."
              aria-label="Search tracked routes"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100 dark:placeholder-slate-500 dark:focus:bg-slate-950"
            />
          </div>
        </div>

        {/* Summary Metrics Strip */}
        {stats && (
          <div className="mt-6 grid grid-cols-2 gap-3 border-t border-slate-100 pt-5 dark:border-slate-800 sm:grid-cols-4">
            <div className="rounded-lg bg-slate-50 px-4 py-3 dark:bg-slate-950/50">
              <div className="text-xs text-slate-500 dark:text-slate-400">Tracked Routes</div>
              <div className="font-mono-num mt-1 text-lg font-bold text-slate-900 dark:text-white">
                {stats.totalRoutes ?? 0}
              </div>
            </div>
            <div className="rounded-lg bg-slate-50 px-4 py-3 dark:bg-slate-950/50">
              <div className="text-xs text-slate-500 dark:text-slate-400">Active Monitors</div>
              <div className="font-mono-num mt-1 flex items-center gap-1.5 text-lg font-bold text-emerald-600 dark:text-emerald-400">
                <Activity className="h-4 w-4" />
                {stats.activeRoutes ?? 0}
              </div>
            </div>
            <div className="rounded-lg bg-slate-50 px-4 py-3 dark:bg-slate-950/50">
              <div className="text-xs text-slate-500 dark:text-slate-400">Flight Instances</div>
              <div className="font-mono-num mt-1 flex items-center gap-1.5 text-lg font-bold text-slate-900 dark:text-white">
                <Plane className="h-4 w-4 text-blue-500" />
                {stats.totalFlightInstances ?? 0}
              </div>
            </div>
            <div className="rounded-lg bg-slate-50 px-4 py-3 dark:bg-slate-950/50">
              <div className="text-xs text-slate-500 dark:text-slate-400">Price Observations</div>
              <div className="font-mono-num mt-1 flex items-center gap-1.5 text-lg font-bold text-slate-900 dark:text-white">
                <Database className="h-4 w-4 text-blue-500" />
                {stats.totalObservations ?? 0}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Route Directory */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              {searchQuery.trim() ? 'Matching Tracked Routes' : 'Tracked Routes'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {searching
                ? 'Searching tracked routes...'
                : `${routes.length} route${routes.length === 1 ? '' : 's'} displayed`}
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-6 flex items-center justify-between rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-600 dark:text-rose-400">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={loadRoutes}
              className="rounded-md bg-rose-500/20 px-3 py-1 text-xs font-semibold hover:bg-rose-500/30"
            >
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-40 animate-pulse rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900/60"
              />
            ))}
          </div>
        ) : routes.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white/50 p-12 text-center dark:border-slate-800 dark:bg-slate-900/30">
            <Plane className="mx-auto h-10 w-10 text-slate-400" />
            <h3 className="mt-3 text-base font-semibold text-slate-900 dark:text-white">
              {searchQuery.trim() ? 'No matching routes found' : 'No routes are being tracked yet'}
            </h3>
            <p className="mx-auto mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">
              {searchQuery.trim()
                ? 'Searching only displays existing tracked routes. Click "Add Route to Track" if you want to start monitoring this corridor.'
                : 'Add your first IndiGo route (e.g. Hyderabad → Patna) to discover upcoming flights and start recording daily price observations.'}
            </p>
            <button
              type="button"
              onClick={() => setIsAddModalOpen(true)}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500"
            >
              <Plus className="h-4 w-4" />
              Add Route
            </button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {routes.map((route) => (
              <RouteCard key={route._id} route={route} />
            ))}
          </div>
        )}
      </section>

      <AddRouteModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onRouteReady={handleRouteReady}
      />
    </div>
  );
}
