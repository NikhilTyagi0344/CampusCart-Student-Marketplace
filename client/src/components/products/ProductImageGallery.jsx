import { useState } from 'react';
import { ChevronLeft, ChevronRight, ZoomIn, X } from 'lucide-react';
import { getAssetUrl } from '../../utils/formatters';

/**
 * Product image carousel with thumbnail switcher, pointer-tracked zoom inspection,
 * and a full-resolution lightbox view.
 */
export default function ProductImageGallery({ images = [], title = 'Product' }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [zoomActive, setZoomActive] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const safeImages =
    images.length > 0 ? images : [{ url: '/uploads/seed/prod-01-clrs-algorithms.png' }];
  const current = safeImages[Math.min(activeIndex, safeImages.length - 1)];

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    setZoomOrigin({ x, y });
  };

  const prev = () => setActiveIndex((i) => (i - 1 + safeImages.length) % safeImages.length);
  const next = () => setActiveIndex((i) => (i + 1) % safeImages.length);

  return (
    <div className="space-y-3">
      {/* Primary Image Stage */}
      <div
        className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-brand-border bg-emerald-50/40 dark:border-slate-800 dark:bg-slate-900"
        onMouseEnter={() => setZoomActive(true)}
        onMouseLeave={() => setZoomActive(false)}
        onMouseMove={handleMouseMove}
      >
        <img
          src={getAssetUrl(current.url)}
          alt={`${title} image ${activeIndex + 1}`}
          style={
            zoomActive
              ? { transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`, transform: 'scale(1.65)' }
              : undefined
          }
          className="h-full w-full cursor-zoom-in object-cover transition-transform duration-200"
          onClick={() => setLightboxOpen(true)}
        />

        <button
          type="button"
          onClick={() => setLightboxOpen(true)}
          aria-label="Open full-size image zoom"
          className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-xl bg-white/90 px-3 py-1.5 text-xs font-semibold text-brand-navy shadow-sm backdrop-blur hover:bg-white dark:bg-slate-900/90 dark:text-slate-100"
        >
          <ZoomIn className="h-3.5 w-3.5 text-brand-primary" />
          Zoom
        </button>

        {safeImages.length > 1 && (
          <>
            <button
              type="button"
              onClick={prev}
              aria-label="Previous image"
              className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 text-brand-navy shadow-md transition hover:bg-white dark:bg-slate-900/90 dark:text-white"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Next image"
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 text-brand-navy shadow-md transition hover:bg-white dark:bg-slate-900/90 dark:text-white"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </>
        )}
      </div>

      {/* Thumbnail Navigation */}
      {safeImages.length > 1 && (
        <div className="flex gap-2.5 overflow-x-auto pb-1">
          {safeImages.map((img, idx) => (
            <button
              key={img.url + idx}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={`h-16 w-20 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                idx === activeIndex
                  ? 'border-brand-primary ring-2 ring-emerald-500/20'
                  : 'border-brand-border opacity-70 hover:opacity-100 dark:border-slate-700'
              }`}
            >
              <img
                src={getAssetUrl(img.url)}
                alt={`${title} thumbnail ${idx + 1}`}
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </div>
      )}

      {/* Lightbox Modal */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-sm"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="Close zoom preview"
            className="absolute right-5 top-5 rounded-full bg-white/15 p-2 text-white hover:bg-white/25"
          >
            <X className="h-6 w-6" />
          </button>
          <img
            src={getAssetUrl(current.url)}
            alt={title}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[88vh] max-w-[92vw] rounded-2xl object-contain shadow-2xl"
          />
        </div>
      )}
    </div>
  );
}
