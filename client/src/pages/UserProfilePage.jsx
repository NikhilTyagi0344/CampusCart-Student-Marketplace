import { Link } from 'react-router-dom';
import { Edit3, GraduationCap, Mail, MapPin, Phone, ShieldCheck, Star } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import Button from '../components/common/Button';
import RatingStars from '../components/common/RatingStars';
import useAuthStore from '../store/useAuthStore';
import { formatDate, getAssetUrl } from '../utils/formatters';

export default function UserProfilePage() {
  const user = useAuthStore((s) => s.user);

  if (!user) return null;

  return (
    <DashboardLayout
      title="My Profile"
      subtitle="Your campus identity, seller rating, and contact details."
      actions={
        <Link to="/profile/edit">
          <Button variant="primary">
            <Edit3 className="h-4 w-4" />
            Edit Profile
          </Button>
        </Link>
      }
    >
      <div className="cc-card p-6 sm:p-8">
        <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center">
          {user.avatar ? (
            <img
              src={getAssetUrl(user.avatar)}
              alt={user.fullName}
              className="h-24 w-24 rounded-2xl object-cover shadow-sm"
            />
          ) : (
            <div className="flex h-24 w-24 items-center justify-center rounded-2xl bg-brand-primary font-heading text-3xl font-extrabold text-white">
              {user.fullName?.[0]}
            </div>
          )}

          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="font-heading text-2xl font-extrabold text-brand-navy dark:text-white">
                {user.fullName}
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-0.5 text-xs font-bold text-brand-dark dark:bg-emerald-950 dark:text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5 text-brand-primary" />
                {user.rollNumber || user.role.toUpperCase()}
              </span>
            </div>
            <p className="text-sm text-brand-muted">
              {user.branch} • {user.academicYear}
            </p>
            <div className="flex items-center gap-2 pt-1">
              <RatingStars rating={user.ratingAverage} count={user.ratingCount} />
              <span className="text-xs text-brand-muted">
                • Member since {formatDate(user.createdAt)}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-8 grid gap-4 border-t border-slate-100 pt-6 sm:grid-cols-2 dark:border-slate-800">
          <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/50">
            <p className="flex items-center gap-2 text-xs font-semibold text-brand-muted">
              <Mail className="h-3.5 w-3.5 text-brand-primary" />
              College Email
            </p>
            <p className="mt-1 text-sm font-bold text-brand-navy dark:text-white">{user.email}</p>
          </div>
          <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/50">
            <p className="flex items-center gap-2 text-xs font-semibold text-brand-muted">
              <GraduationCap className="h-3.5 w-3.5 text-brand-primary" />
              Department & Year
            </p>
            <p className="mt-1 text-sm font-bold text-brand-navy dark:text-white">
              {user.branch} ({user.academicYear})
            </p>
          </div>
          <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/50">
            <p className="flex items-center gap-2 text-xs font-semibold text-brand-muted">
              <MapPin className="h-3.5 w-3.5 text-brand-primary" />
              Hostel / Campus Block
            </p>
            <p className="mt-1 text-sm font-bold text-brand-navy dark:text-white">
              {user.hostelOrBlock || 'Not specified'}
            </p>
          </div>
          <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/50">
            <p className="flex items-center gap-2 text-xs font-semibold text-brand-muted">
              <Phone className="h-3.5 w-3.5 text-brand-primary" />
              Campus Contact
            </p>
            <p className="mt-1 text-sm font-bold text-brand-navy dark:text-white">
              {user.phone || 'Not shared'}
            </p>
          </div>
        </div>

        {user.bio && (
          <div className="mt-6 rounded-2xl border border-slate-100 p-4 dark:border-slate-800">
            <p className="text-xs font-bold uppercase tracking-wider text-brand-muted">About Me</p>
            <p className="mt-1.5 text-sm leading-relaxed text-brand-navy dark:text-slate-200">
              {user.bio}
            </p>
          </div>
        )}

        <div className="mt-6 flex flex-wrap gap-3">
          <Link to={`/sellers/${user._id}`}>
            <Button variant="outline">
              <Star className="h-4 w-4 text-amber-400" />
              Preview Public Storefront
            </Button>
          </Link>
          <Link to="/reviews">
            <Button variant="outline">View My Ratings & Reviews</Button>
          </Link>
        </div>
      </div>
    </DashboardLayout>
  );
}
