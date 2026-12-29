import { Link } from 'react-router-dom';
import MainLayout from '../layouts/MainLayout';
import EmptyStateIllustration from '../components/brand/EmptyStateIllustration';
import Button from '../components/common/Button';

export default function NotFoundPage() {
  return (
    <MainLayout>
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <EmptyStateIllustration variant="search" />
        <p className="mt-4 font-heading text-5xl font-extrabold text-brand-primary">404</p>
        <h1 className="mt-2 font-heading text-2xl font-extrabold text-brand-navy dark:text-white">
          Page Not Found on Campus
        </h1>
        <p className="mt-2 text-sm text-brand-muted dark:text-slate-400">
          The page or product listing you looked for may have moved or been removed.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link to="/">
            <Button variant="primary">Back to Home</Button>
          </Link>
          <Link to="/explore">
            <Button variant="outline">Explore Marketplace</Button>
          </Link>
        </div>
      </div>
    </MainLayout>
  );
}
