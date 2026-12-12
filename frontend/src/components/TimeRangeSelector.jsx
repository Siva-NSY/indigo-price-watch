import { Calendar } from 'lucide-react';

export const TIME_RANGES = [
  { key: '3D', label: '3D', title: 'Last 3 days' },
  { key: '1W', label: '1W', title: 'Last 7 days' },
  { key: '1M', label: '1M', title: 'Last 30 days' },
  { key: '2M', label: '2M', title: 'Last 60 days' },
  { key: '3M', label: '3M', title: 'Last 90 days' },
  { key: '6M', label: '6M', title: 'Last 180 days' },
  { key: '1Y', label: '1Y', title: 'Last 365 days' },
  { key: 'ALL', label: 'ALL', title: 'Entire tracking history' },
];

export function TimeRangeSelector({
  selectedRange,
  onSelectRange,
  customFrom,
  customTo,
  onCustomChange,
  showCustom,
  onToggleCustom,
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div
        role="group"
        aria-label="Select historical graph time range"
        className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-950"
      >
        {TIME_RANGES.map((r) => {
          const active = !showCustom && selectedRange === r.key;
          return (
            <button
              key={r.key}
              type="button"
              title={r.title}
              aria-pressed={active}
              onClick={() => onSelectRange(r.key)}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                active
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-white hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white'
              }`}
            >
              {r.label}
            </button>
          );
        })}

        <button
          type="button"
          aria-pressed={showCustom}
          onClick={onToggleCustom}
          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
            showCustom
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-white hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white'
          }`}
        >
          <Calendar className="h-3.5 w-3.5" />
          Custom
        </button>
      </div>

      {showCustom && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <label className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
            <span>From</span>
            <input
              type="date"
              value={customFrom}
              onChange={(e) => onCustomChange(e.target.value, customTo)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </label>
          <label className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
            <span>To</span>
            <input
              type="date"
              value={customTo}
              onChange={(e) => onCustomChange(customFrom, e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </label>
        </div>
      )}
    </div>
  );
}
