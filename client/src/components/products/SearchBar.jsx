import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, Search, Tag, Trash2, X } from 'lucide-react';
import api from '../../services/api';
import useDebounce from '../../hooks/useDebounce';
import useAuthStore from '../../store/useAuthStore';
import { formatINR, getAssetUrl } from '../../utils/formatters';

/**
 * Prominent marketplace search bar featuring debounced typeahead suggestions,
 * matching categories, and persistent recent search history.
 */
export default function SearchBar({
  initialValue = '',
  placeholder = 'Search textbooks, Casio calculators, laptops, bicycles...',
  onSearchSubmit,
  size = 'md',
}) {
  const navigate = useNavigate();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const [query, setQuery] = useState(initialValue);
  const [open, setOpen] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [history, setHistory] = useState([]);
  const containerRef = useRef(null);
  const debouncedQuery = useDebounce(query, 280);

  useEffect(() => {
    setQuery(initialValue);
  }, [initialValue]);

  useEffect(() => {
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    if (!open) return;
    let active = true;
    api
      .get('/products/suggestions', { params: { q: debouncedQuery } })
      .then(({ data }) => {
        if (!active) return;
        setSuggestions(data.suggestions || []);
        setCategories(data.categories || []);
        setHistory(data.searchHistory || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [debouncedQuery, open]);

  const executeSearch = (term) => {
    const clean = term.trim();
    setOpen(false);
    if (onSearchSubmit) {
      onSearchSubmit(clean);
    } else {
      navigate(clean ? `/explore?q=${encodeURIComponent(clean)}` : '/explore');
    }
  };

  const handleClearHistory = async (e) => {
    e.stopPropagation();
    try {
      await api.delete('/auth/search-history');
      setHistory([]);
    } catch {
      // Ignore if guest
    }
  };

  const heightClass = size === 'lg' ? 'h-14 text-base' : 'h-11 text-sm';

  return (
    <div ref={containerRef} className="relative w-full">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          executeSearch(query);
        }}
        className="relative flex items-center"
      >
        <Search className="pointer-events-none absolute left-4 h-5 w-5 text-brand-muted" />
        <input
          type="text"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          placeholder={placeholder}
          aria-label="Search marketplace products"
          className={`${heightClass} w-full rounded-2xl border border-brand-border bg-white pl-11 pr-28 text-brand-navy shadow-sm transition placeholder:text-brand-muted focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100`}
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              if (onSearchSubmit) onSearchSubmit('');
            }}
            aria-label="Clear search query"
            className="absolute right-24 rounded-full p-1 text-brand-muted hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        )}
        <button
          type="submit"
          className="absolute right-1.5 rounded-xl bg-brand-primary px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-700 sm:text-sm"
        >
          Search
        </button>
      </form>

      {/* Dropdown Suggestions & History */}
      {open && (suggestions.length > 0 || categories.length > 0 || history.length > 0) && (
        <div className="absolute left-0 right-0 top-full z-40 mt-2 overflow-hidden rounded-2xl border border-brand-border bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900">
          {categories.length > 0 && (
            <div className="border-b border-slate-100 p-3 dark:border-slate-800">
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-brand-muted">
                Matching Categories
              </p>
              <div className="flex flex-wrap gap-2">
                {categories.map((cat) => (
                  <button
                    key={cat._id}
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      navigate(`/categories/${cat.slug}`);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-brand-dark hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300"
                  >
                    <Tag className="h-3.5 w-3.5" />
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {suggestions.length > 0 && (
            <div className="p-2">
              <p className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-brand-muted">
                Suggested Listings
              </p>
              {suggestions.map((item) => (
                <button
                  key={item._id}
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    navigate(`/products/${item._id}`);
                  }}
                  className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <img
                    src={getAssetUrl(item.images?.[0]?.url)}
                    alt={item.title}
                    className="h-10 w-12 rounded-lg object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-brand-navy dark:text-white">
                      {item.title}
                    </p>
                    <p className="text-xs text-brand-muted">
                      {item.brand} • {item.categoryName}
                    </p>
                  </div>
                  <span className="text-sm font-bold text-brand-primary">
                    {formatINR(item.sellingPrice)}
                  </span>
                </button>
              ))}
            </div>
          )}

          {isAuthenticated && history.length > 0 && !query.trim() && (
            <div className="border-t border-slate-100 p-3 dark:border-slate-800">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-muted">
                  Recent Searches
                </p>
                <button
                  type="button"
                  onClick={handleClearHistory}
                  className="inline-flex items-center gap-1 text-xs font-medium text-brand-muted hover:text-red-500"
                >
                  <Trash2 className="h-3 w-3" />
                  Clear
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {history.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => {
                      setQuery(term);
                      executeSearch(term);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-brand-border bg-slate-50 px-3 py-1 text-xs font-medium text-brand-navy hover:border-brand-primary dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <Clock className="h-3 w-3 text-brand-muted" />
                    {term}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
