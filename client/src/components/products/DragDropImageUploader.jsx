import { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ImagePlus, Trash2, UploadCloud } from 'lucide-react';
import toast from 'react-hot-toast';
import { getAssetUrl } from '../../utils/formatters';

const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const MAX_SIZE_BYTES = 5 * 1024 * 1024;
const MAX_IMAGES = 6;

/**
 * Drag-and-drop multi-image uploader supporting client-side MIME/size validation,
 * instant local previews, deletion, and intuitive reordering (move left/right).
 * Unified item format: `{ id, url, file?, isExisting }`.
 */
export default function DragDropImageUploader({ images = [], onChange }) {
  const inputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  const validateAndAddFiles = (fileList) => {
    const incoming = Array.from(fileList || []);
    if (!incoming.length) return;

    const remainingSlots = MAX_IMAGES - images.length;
    if (remainingSlots <= 0) {
      toast.error(`Maximum ${MAX_IMAGES} images allowed per listing.`);
      return;
    }

    const validAdded = [];
    for (const file of incoming.slice(0, remainingSlots)) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        toast.error(`"${file.name}" rejected: only JPG, PNG, and WEBP images are supported.`);
        continue;
      }
      if (file.size > MAX_SIZE_BYTES) {
        toast.error(`"${file.name}" exceeds the 5 MB file size limit.`);
        continue;
      }
      validAdded.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        url: URL.createObjectURL(file),
        file,
        isExisting: false,
      });
    }

    if (validAdded.length > 0) {
      onChange([...images, ...validAdded]);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    validateAndAddFiles(e.dataTransfer.files);
  };

  const handleRemove = (idx) => {
    const target = images[idx];
    if (target && !target.isExisting && target.url.startsWith('blob:')) {
      URL.revokeObjectURL(target.url);
    }
    onChange(images.filter((_, i) => i !== idx));
  };

  const moveImage = (idx, direction) => {
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= images.length) return;
    const copy = [...images];
    const [moved] = copy.splice(idx, 1);
    copy.splice(targetIdx, 0, moved);
    onChange(copy);
  };

  return (
    <div className="space-y-4">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-8 text-center transition ${
          isDragging
            ? 'border-brand-primary bg-emerald-50 dark:bg-emerald-950/30'
            : 'border-brand-border bg-slate-50/70 hover:border-brand-primary hover:bg-emerald-50/40 dark:border-slate-700 dark:bg-slate-900/60'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          className="hidden"
          onChange={(e) => {
            validateAndAddFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-brand-primary dark:bg-emerald-950">
          <UploadCloud className="h-6 w-6" />
        </div>
        <p className="mt-3 text-sm font-semibold text-brand-navy dark:text-white">
          Drag & drop product photos here, or click to browse
        </p>
        <p className="mt-1 text-xs text-brand-muted dark:text-slate-400">
          Up to {MAX_IMAGES} photos • JPG, PNG, or WEBP • Max 5 MB each • First photo is the cover
        </p>
      </div>

      {images.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {images.map((img, idx) => (
            <div
              key={img.id || img.url}
              className="group relative overflow-hidden rounded-xl border border-brand-border bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
                <img
                  src={img.isExisting ? getAssetUrl(img.url) : img.url}
                  alt={`Listing preview ${idx + 1}`}
                  className="h-full w-full object-cover"
                />
              </div>

              {idx === 0 && (
                <span className="absolute left-2 top-2 rounded-md bg-brand-primary px-2 py-0.5 text-[10px] font-bold text-white shadow">
                  Cover Photo
                </span>
              )}

              <div className="flex items-center justify-between border-t border-slate-100 px-2 py-1.5 dark:border-slate-800">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveImage(idx, -1)}
                    aria-label="Move photo left"
                    className="rounded p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-30 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === images.length - 1}
                    onClick={() => moveImage(idx, 1)}
                    aria-label="Move photo right"
                    className="rounded p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-30 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => handleRemove(idx)}
                  aria-label="Remove photo"
                  className="rounded p-1 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/60"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
          {images.length < MAX_IMAGES && (
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="flex aspect-[4/3] flex-col items-center justify-center rounded-xl border border-dashed border-brand-border text-xs font-medium text-brand-muted transition hover:border-brand-primary hover:text-brand-primary dark:border-slate-700"
            >
              <ImagePlus className="mb-1 h-5 w-5" />
              Add More
            </button>
          )}
        </div>
      )}
    </div>
  );
}
