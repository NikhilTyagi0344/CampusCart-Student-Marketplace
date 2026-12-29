import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Tag } from 'lucide-react';
import DragDropImageUploader from './DragDropImageUploader';
import Button from '../common/Button';
import api from '../../services/api';
import { CAMPUS_PICKUP_LOCATIONS, PRODUCT_CONDITIONS } from '../../utils/categoryIcons';

/**
 * Shared listing form powering both SellProductPage and EditProductPage
 * so validation, discount calculation, and drag-and-drop photo management stay uniform.
 */
export default function ProductForm({
  initialData = null,
  onSubmitForm,
  submitting = false,
  submitLabel = 'Publish Listing',
}) {
  const [categories, setCategories] = useState([]);
  const [images, setImages] = useState(() =>
    (initialData?.images || []).map((img, idx) => ({
      id: `existing-${idx}-${img.url}`,
      url: img.url,
      isExisting: true,
    }))
  );

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm({
    defaultValues: {
      title: initialData?.title || '',
      category: initialData?.category?._id || initialData?.category || '',
      description: initialData?.description || '',
      originalPrice: initialData?.originalPrice || '',
      sellingPrice: initialData?.sellingPrice || '',
      condition: initialData?.condition || 'Like New',
      brand: initialData?.brand || '',
      purchaseYear: initialData?.purchaseYear || 2025,
      isNegotiable: initialData?.isNegotiable ?? true,
      pickupLocation: initialData?.pickupLocation || CAMPUS_PICKUP_LOCATIONS[0],
      status: initialData?.status || 'available',
      tags: Array.isArray(initialData?.tags) ? initialData.tags.join(', ') : '',
    },
  });

  useEffect(() => {
    api
      .get('/categories')
      .then((res) => {
        const list = res.data.categories || [];
        setCategories(list);
        if (!initialData?.category && list[0]?._id) {
          setValue('category', list[0]._id);
        }
      })
      .catch(() => {});
  }, [initialData, setValue]);

  const origPrice = Number(watch('originalPrice')) || 0;
  const sellPrice = Number(watch('sellingPrice')) || 0;
  const calculatedDiscount =
    origPrice > 0 && sellPrice >= 0 && sellPrice <= origPrice
      ? Math.round(((origPrice - sellPrice) / origPrice) * 100)
      : 0;

  const submitWithMode = (overrideStatus) =>
    handleSubmit((values) => {
      onSubmitForm({ ...values, status: overrideStatus || values.status }, images);
    });

  return (
    <form onSubmit={submitWithMode()} className="space-y-6" noValidate>
      {/* Images */}
      <div className="cc-card p-6">
        <h2 className="font-heading text-lg font-bold text-brand-navy dark:text-white">
          Product Photos
        </h2>
        <p className="mb-4 mt-1 text-xs text-brand-muted dark:text-slate-400">
          Add clear photos from different angles. Reorder arrows let you choose your cover photo.
        </p>
        <DragDropImageUploader images={images} onChange={setImages} />
      </div>

      {/* Core Details */}
      <div className="cc-card space-y-4 p-6">
        <h2 className="font-heading text-lg font-bold text-brand-navy dark:text-white">
          Listing Information
        </h2>

        <div>
          <label className="cc-label" htmlFor="prod-title">
            Product Title *
          </label>
          <input
            id="prod-title"
            type="text"
            placeholder="e.g. Casio fx-991EX ClassWiz Scientific Calculator"
            className="cc-input"
            {...register('title', {
              required: 'Product title is required',
              minLength: { value: 3, message: 'Title must be at least 3 characters' },
            })}
          />
          {errors.title && <p className="mt-1 text-xs text-red-500">{errors.title.message}</p>}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="cc-label" htmlFor="prod-category">
              Category *
            </label>
            <select
              id="prod-category"
              className="cc-input"
              {...register('category', { required: 'Please select a category' })}
            >
              {categories.map((cat) => (
                <option key={cat._id} value={cat._id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="cc-label" htmlFor="prod-condition">
              Condition *
            </label>
            <select
              id="prod-condition"
              className="cc-input"
              {...register('condition', { required: true })}
            >
              {PRODUCT_CONDITIONS.map((cond) => (
                <option key={cond} value={cond}>
                  {cond}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="cc-label" htmlFor="prod-description">
            Description *
          </label>
          <textarea
            id="prod-description"
            rows={4}
            placeholder="Mention specs, accessories included, usage duration, and any minor wear..."
            className="cc-input"
            {...register('description', {
              required: 'Description is required',
              minLength: { value: 10, message: 'Provide at least 10 characters' },
            })}
          />
          {errors.description && (
            <p className="mt-1 text-xs text-red-500">{errors.description.message}</p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="cc-label" htmlFor="prod-brand">
              Brand
            </label>
            <input
              id="prod-brand"
              type="text"
              placeholder="e.g. Casio, Dell, Pearson"
              className="cc-input"
              {...register('brand')}
            />
          </div>
          <div>
            <label className="cc-label" htmlFor="prod-year">
              Purchase Year
            </label>
            <input
              id="prod-year"
              type="number"
              min="2010"
              max="2027"
              className="cc-input"
              {...register('purchaseYear')}
            />
          </div>
          <div>
            <label className="cc-label" htmlFor="prod-pickup">
              Campus Pickup Location *
            </label>
            <select
              id="prod-pickup"
              className="cc-input"
              {...register('pickupLocation', { required: 'Pickup location is required' })}
            >
              {CAMPUS_PICKUP_LOCATIONS.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="cc-label" htmlFor="prod-tags">
            Search Tags (comma separated)
          </label>
          <input
            id="prod-tags"
            type="text"
            placeholder="e.g. calculator, exam, cse, semester"
            className="cc-input"
            {...register('tags')}
          />
        </div>
      </div>

      {/* Pricing & Availability */}
      <div className="cc-card space-y-4 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-heading text-lg font-bold text-brand-navy dark:text-white">
            Pricing & Availability
          </h2>
          {calculatedDiscount > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-3 py-1 text-xs font-bold text-brand-accent dark:bg-orange-950/60">
              <Tag className="h-3.5 w-3.5" />
              Auto Discount: {calculatedDiscount}% OFF
            </span>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="cc-label" htmlFor="prod-orig">
              Original MRP Price (₹) *
            </label>
            <input
              id="prod-orig"
              type="number"
              min="1"
              placeholder="1595"
              className="cc-input"
              {...register('originalPrice', {
                required: 'Original price is required',
                min: { value: 1, message: 'Must be at least ₹1' },
              })}
            />
            {errors.originalPrice && (
              <p className="mt-1 text-xs text-red-500">{errors.originalPrice.message}</p>
            )}
          </div>

          <div>
            <label className="cc-label" htmlFor="prod-sell">
              Your Selling Price (₹) *
            </label>
            <input
              id="prod-sell"
              type="number"
              min="0"
              placeholder="890"
              className="cc-input"
              {...register('sellingPrice', {
                required: 'Selling price is required',
                min: { value: 0, message: 'Cannot be negative' },
                validate: (val) =>
                  !origPrice || Number(val) <= origPrice || 'Selling price cannot exceed original price',
              })}
            />
            {errors.sellingPrice && (
              <p className="mt-1 text-xs text-red-500">{errors.sellingPrice.message}</p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-brand-navy dark:text-slate-200">
            <input
              type="checkbox"
              className="h-4 w-4 rounded text-brand-primary focus:ring-emerald-500"
              {...register('isNegotiable')}
            />
            <span>Open to price offers (Negotiable)</span>
          </label>

          {initialData && (
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-brand-muted" htmlFor="prod-status">
                Availability:
              </label>
              <select id="prod-status" className="cc-input w-40 py-1.5 text-sm" {...register('status')}>
                <option value="available">Available</option>
                <option value="draft">Draft</option>
                <option value="sold">Sold</option>
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-end gap-3">
        <Button
          type="button"
          variant="outline"
          disabled={submitting}
          onClick={submitWithMode('draft')}
        >
          Save as Draft
        </Button>
        <Button
          type="button"
          variant="primary"
          size="lg"
          loading={submitting}
          onClick={submitWithMode(initialData ? undefined : 'available')}
        >
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
