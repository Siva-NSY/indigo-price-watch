import { useEffect, useRef, useState } from 'react';
import { MapPin, X } from 'lucide-react';
import { filterAirports } from '../utils/airports';

export function AirportAutocomplete({
  id,
  label,
  value,
  onSelect,
  excludeCode,
  placeholder = 'City or IATA code (e.g. Hyderabad, HYD)',
}) {
  const [query, setQuery] = useState(value ? `${value.city} (${value.code})` : '');
  const [open, setOpen] = useState(false);
  const [highlightIndex, setHighlightIndex] = useState(0);
  const containerRef = useRef(null);

  useEffect(() => {
    if (value) {
      setQuery(`${value.city} (${value.code})`);
    } else {
      setQuery('');
    }
  }, [value]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const searchTerm = value && query === `${value.city} (${value.code})` ? '' : query;
  const suggestions = filterAirports(searchTerm, excludeCode);

  const handleSelectAirport = (airport) => {
    onSelect(airport);
    setQuery(`${airport.city} (${airport.code})`);
    setOpen(false);
  };

  const handleKeyDown = (e) => {
    if (!open && (e.key === 'ArrowDown' || e.key === 'Enter')) {
      setOpen(true);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightIndex((i) => Math.min(i + 1, Math.max(suggestions.length - 1, 0)));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter' && open && suggestions[highlightIndex]) {
      e.preventDefault();
      handleSelectAirport(suggestions[highlightIndex]);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <label
        htmlFor={id}
        className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
      >
        {label}
      </label>
      <div className="relative">
        <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          id={id}
          type="text"
          value={query}
          onFocus={() => {
            setOpen(true);
            setHighlightIndex(0);
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            if (value) onSelect(null);
            setOpen(true);
            setHighlightIndex(0);
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          autoComplete="off"
          className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-9 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder-slate-500"
        />
        {query && (
          <button
            type="button"
            aria-label={`Clear ${label}`}
            onClick={() => {
              setQuery('');
              onSelect(null);
              setOpen(true);
            }}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {open && (
        <ul
          role="listbox"
          className="absolute z-30 mt-1.5 max-h-64 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white p-1 shadow-xl dark:border-slate-700 dark:bg-slate-900"
        >
          {suggestions.length === 0 ? (
            <li className="px-3 py-2.5 text-xs text-slate-500 dark:text-slate-400">
              No matching IndiGo airports found.
            </li>
          ) : (
            suggestions.map((airport, idx) => (
              <li key={airport.code}>
                <button
                  type="button"
                  onClick={() => handleSelectAirport(airport)}
                  onMouseEnter={() => setHighlightIndex(idx)}
                  className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm transition ${
                    idx === highlightIndex
                      ? 'bg-blue-50 text-blue-900 dark:bg-blue-500/15 dark:text-blue-200'
                      : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800'
                  }`}
                >
                  <div>
                    <div className="font-medium">{airport.city}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">{airport.name}</div>
                  </div>
                  <span className="font-mono-num rounded bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-blue-300">
                    {airport.code}
                  </span>
                </button>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
