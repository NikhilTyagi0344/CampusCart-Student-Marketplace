import { Link } from 'react-router-dom';
import EmptyStateIllustration from '../brand/EmptyStateIllustration';
import Button from './Button';

export default function EmptyState({
  variant = 'search',
  title,
  description,
  actionLabel,
  actionTo,
  onAction,
}) {
  return (
    <div className="cc-card mx-auto max-w-lg px-6 py-12 text-center">
      <EmptyStateIllustration variant={variant} />
      <h3 className="mt-4 font-heading text-lg font-bold text-brand-navy dark:text-white">
        {title}
      </h3>
      {description && (
        <p className="mt-1.5 text-sm text-brand-muted dark:text-slate-400">{description}</p>
      )}
      {actionLabel && actionTo && (
        <div className="mt-5">
          <Link to={actionTo}>
            <Button variant="primary">{actionLabel}</Button>
          </Link>
        </div>
      )}
      {actionLabel && onAction && !actionTo && (
        <div className="mt-5">
          <Button variant="primary" onClick={onAction}>
            {actionLabel}
          </Button>
        </div>
      )}
    </div>
  );
}
