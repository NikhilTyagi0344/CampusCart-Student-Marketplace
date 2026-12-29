import { Star } from 'lucide-react';

/**
 * Displays a 5-star rating indicator or lets buyers interactively pick 1-5 stars in review forms.
 */
export default function RatingStars({
  rating = 0,
  count = null,
  interactive = false,
  onChange,
  size = 'sm',
}) {
  const iconClass = size === 'lg' ? 'h-5 w-5' : size === 'md' ? 'h-4 w-4' : 'h-3.5 w-3.5';
  const rounded = Math.round(Number(rating) || 0);

  return (
    <div className="inline-flex items-center gap-1.5">
      <div className="flex items-center gap-0.5" role={interactive ? 'radiogroup' : undefined}>
        {[1, 2, 3, 4, 5].map((star) => {
          const filled = star <= (interactive ? Number(rating) : rounded);
          if (interactive) {
            return (
              <button
                key={star}
                type="button"
                onClick={() => onChange?.(star)}
                aria-label={`Rate ${star} stars`}
                className="rounded p-0.5 transition-transform hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
              >
                <Star
                  className={`${iconClass} ${
                    filled
                      ? 'fill-amber-400 text-amber-400'
                      : 'text-slate-300 dark:text-slate-600'
                  }`}
                />
              </button>
            );
          }
          return (
            <Star
              key={star}
              className={`${iconClass} ${
                filled ? 'fill-amber-400 text-amber-400' : 'text-slate-300 dark:text-slate-600'
              }`}
            />
          );
        })}
      </div>
      {!interactive && (
        <span className="text-xs font-medium text-brand-muted dark:text-slate-400">
          {Number(rating) > 0 ? Number(rating).toFixed(1) : 'New'}
          {count !== null && count > 0 ? ` (${count})` : ''}
        </span>
      )}
    </div>
  );
}
