import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Eye, EyeOff, LogIn, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import MainLayout from '../layouts/MainLayout';
import Button from '../components/common/Button';
import useAuthStore from '../store/useAuthStore';
import useCartStore from '../store/useCartStore';
import useWishlistStore from '../store/useWishlistStore';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const loginStudent = useAuthStore((s) => s.loginStudent);
  const fetchCart = useCartStore((s) => s.fetchCart);
  const fetchWishlist = useWishlistStore((s) => s.fetchWishlist);

  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm();

  const redirectPath = location.state?.from || '/dashboard';

  const onSubmit = async (formData) => {
    setSubmitting(true);
    try {
      await loginStudent(formData);
      await Promise.all([fetchCart(), fetchWishlist()]);
      toast.success('Welcome back to CampusCart!');
      navigate(redirectPath, { replace: true });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid college email or password.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemoStudent = () => {
    setValue('email', 'aarav.sharma@campuscart.edu.in');
    setValue('password', 'Student@123');
  };

  return (
    <MainLayout>
      <div className="mx-auto flex max-w-md px-4 py-12 sm:px-6">
        <div className="cc-card w-full p-6 sm:p-8">
          <div className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-brand-primary dark:bg-emerald-950">
              <LogIn className="h-6 w-6" />
            </div>
            <h1 className="mt-4 font-heading text-2xl font-extrabold text-brand-navy dark:text-white">
              Student Login
            </h1>
            <p className="mt-1 text-sm text-brand-muted dark:text-slate-400">
              Sign in to manage listings, offers, messages, and campus pickups.
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
            <div>
              <label className="cc-label" htmlFor="email">
                College Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="aarav.sharma@campuscart.edu.in"
                className="cc-input"
                {...register('email', { required: 'College email is required' })}
              />
              {errors.email && <p className="mt-1 text-xs text-red-500">{errors.email.message}</p>}
            </div>

            <div>
              <label className="cc-label" htmlFor="password">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  className="cc-input pr-11"
                  {...register('password', { required: 'Password is required' })}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-brand-muted hover:text-brand-navy"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-xs text-red-500">{errors.password.message}</p>
              )}
            </div>

            <Button type="submit" variant="primary" size="lg" loading={submitting} className="w-full">
              Sign In
            </Button>
          </form>

          {/* Local Demo Student Helper */}
          <div className="mt-5 rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/60">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="inline-flex items-center gap-1 text-xs font-bold text-brand-dark dark:text-emerald-300">
                  <Sparkles className="h-3.5 w-3.5 text-brand-accent" />
                  Local Demo Student Account
                </p>
                <p className="mt-0.5 text-xs text-brand-muted dark:text-slate-400">
                  aarav.sharma@campuscart.edu.in / Student@123
                </p>
              </div>
              <Button type="button" variant="secondary" size="sm" onClick={fillDemoStudent}>
                Autofill
              </Button>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-2 text-center text-sm text-brand-muted dark:text-slate-400">
            <p>
              New student on campus?{' '}
              <Link to="/register" className="font-semibold text-brand-primary hover:underline">
                Create account
              </Link>
            </p>
            <p className="text-xs">
              Are you a marketplace moderator?{' '}
              <Link to="/admin/login" className="font-semibold text-brand-navy hover:underline dark:text-slate-200">
                Admin Login
              </Link>
            </p>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
