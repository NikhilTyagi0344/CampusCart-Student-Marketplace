import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Eye, EyeOff, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import MainLayout from '../layouts/MainLayout';
import Button from '../components/common/Button';
import useAuthStore from '../store/useAuthStore';

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const loginAdmin = useAuthStore((s) => s.loginAdmin);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm();

  const onSubmit = async (formData) => {
    setSubmitting(true);
    try {
      await loginAdmin(formData);
      toast.success('Administrator portal unlocked.');
      navigate(location.state?.from || '/admin', { replace: true });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Administrator sign-in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MainLayout>
      <div className="mx-auto flex max-w-md px-4 py-12 sm:px-6">
        <div className="cc-card w-full p-6 sm:p-8">
          <div className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 text-emerald-400 dark:bg-emerald-950">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <h1 className="mt-4 font-heading text-2xl font-extrabold text-brand-navy dark:text-white">
              Administrator Login
            </h1>
            <p className="mt-1 text-sm text-brand-muted dark:text-slate-400">
              Protected governance portal for CampusCart moderators.
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
            <div>
              <label className="cc-label" htmlFor="admin-email">
                Admin Email
              </label>
              <input
                id="admin-email"
                type="email"
                autoComplete="email"
                placeholder="admin@campuscart.edu.in"
                className="cc-input"
                {...register('email', { required: 'Admin email is required' })}
              />
              {errors.email && <p className="mt-1 text-xs text-red-500">{errors.email.message}</p>}
            </div>

            <div>
              <label className="cc-label" htmlFor="admin-password">
                Password
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Administrator password"
                  className="cc-input pr-11"
                  {...register('password', { required: 'Password is required' })}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label="Toggle password visibility"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-brand-muted"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-xs text-red-500">{errors.password.message}</p>
              )}
            </div>

            <Button type="submit" variant="primary" size="lg" loading={submitting} className="w-full">
              Sign In to Admin Console
            </Button>
          </form>

          <div className="mt-5 rounded-2xl border border-brand-border bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/60">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs">
                <p className="font-bold text-brand-navy dark:text-white">Local Demo Admin</p>
                <p className="text-brand-muted">admin@campuscart.edu.in / Admin@1234</p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setValue('email', 'admin@campuscart.edu.in');
                  setValue('password', 'Admin@1234');
                }}
              >
                Autofill
              </Button>
            </div>
          </div>

          <p className="mt-5 text-center text-xs text-brand-muted">
            Looking for student sign-in?{' '}
            <Link to="/login" className="font-semibold text-brand-primary hover:underline">
              Student Login
            </Link>
          </p>
        </div>
      </div>
    </MainLayout>
  );
}
