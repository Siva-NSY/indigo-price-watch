import { useState } from 'react';
import { ArrowRightLeft, Loader2, Plus, X, AlertCircle } from 'lucide-react';
import { AirportAutocomplete } from './AirportAutocomplete';
import { api } from '../services/api';

export function AddRouteModal({ isOpen, onClose, onRouteReady }) {
  const [origin, setOrigin] = useState(null);
  const [destination, setDestination] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  if (!isOpen) return null;

  const handleSwap = () => {
    setOrigin(destination);
    setDestination(origin);
    setError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!origin || !destination) {
      setError('Please select both an origin and destination airport from the list.');
      return;
    }
    if (origin.code === destination.code) {
      setError('Origin and destination airports cannot be identical.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.createRoute(origin.code, destination.code);
      const route = res.data?.route || res.route;
      onRouteReady(route, Boolean(res.data?.alreadyExists));
      setOrigin(null);
      setDestination(null);
      onClose();
    } catch (err) {
      setError(err.message || 'Unable to start tracking this route.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-route-title"
        className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex items-start justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
          <div>
            <h2 id="add-route-title" className="text-lg font-semibold text-slate-900 dark:text-white">
              Track New IndiGo Route
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Discovers all upcoming bookable dates and begins automated daily fare tracking from today.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <AirportAutocomplete
            id="origin-airport"
            label="Origin Airport"
            value={origin}
            onSelect={(val) => {
              setOrigin(val);
              setError(null);
            }}
            excludeCode={destination?.code}
          />

          <div className="flex justify-center">
            <button
              type="button"
              onClick={handleSwap}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              <ArrowRightLeft className="h-3.5 w-3.5" />
              Swap Airports
            </button>
          </div>

          <AirportAutocomplete
            id="destination-airport"
            label="Destination Airport"
            value={destination}
            onSelect={(val) => {
              setDestination(val);
              setError(null);
            }}
            excludeCode={origin?.code}
          />

          {origin && destination && (
            <div className="rounded-lg border border-blue-500/20 bg-blue-500/5 px-3.5 py-2.5 text-xs text-blue-700 dark:text-blue-300">
              Route preview:{' '}
              <span className="font-semibold">
                {origin.city} ({origin.code}) → {destination.city} ({destination.code})
              </span>
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-600 dark:text-rose-400">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Starting Tracker...
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" />
                  Start Price Tracking
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
