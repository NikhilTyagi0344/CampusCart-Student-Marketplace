import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Eye, EyeOff, ShieldCheck, UserPlus } from 'lucide-react';
import toast from 'react-hot-toast';
import MainLayout from '../layouts/MainLayout';
import Button from '../components/common/Button';
import useAuthStore from '../store/useAuthStore';
import { evaluatePasswordStrength } from '../utils/formatters';
import { ACADEMIC_YEARS, ENGINEERING_BRANCHES } from '../utils/categoryIcons';

export default function RegisterPage() {
  const navigate = useNavigate();
  const registerStudent = useAuthStore((s) => s.registerStudent);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm({
    defaultValues: {
      branch: ENGINEERING_BRANCHES[0],
      academicYear: '2nd Year',
    },
  });

  const passwordVal = watch('password', '');
  const strength = evaluatePasswordStrength(passwordVal);

  const onSubmit = async (formData) => {
    setSubmitting(true);
    try {
      await registerStudent(formData);
      toast.success('Account created! Welcome to CampusCart.');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed. Please check your details.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MainLayout>
      <div className="mx-auto flex max-w-2xl px-4 py-10 sm:px-6">
        <div className="cc-card w-full p-6 sm:p-8">
          <div className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-brand-primary dark:bg-emerald-950">
              <UserPlus className="h-6 w-6" />
            </div>
            <h1 className="mt-4 font-heading text-2xl font-extrabold text-brand-navy dark:text-white">
              Student Registration
            </h1>
            <p className="mt-1 text-sm text-brand-muted dark:text-slate-400">
              Join CampusCart with your college details to start buying & selling safely.
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-7 space-y-4" noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="cc-label" htmlFor="fullName">
                  Full Name
                </label>
                <input
                  id="fullName"
                  type="text"
                  autoComplete="name"
                  placeholder="e.g. Rohan Sharma"
                  className="cc-input"
                  {...register('fullName', {
                    required: 'Full name is required',
                    minLength: { value: 2, message: 'At least 2 characters required' },
                  })}
                />
                {errors.fullName && (
                  <p className="mt-1 text-xs text-red-500">{errors.fullName.message}</p>
                )}
              </div>

              <div>
                <label className="cc-label" htmlFor="rollNumber">
                  Roll Number
                </label>
                <input
                  id="rollNumber"
                  type="text"
                  placeholder="e.g. 24CSE120"
                  className="cc-input uppercase"
                  {...register('rollNumber', {
                    required: 'Roll number is required',
                    minLength: { value: 3, message: 'Enter a valid roll number' },
                  })}
                />
                {errors.rollNumber && (
                  <p className="mt-1 text-xs text-red-500">{errors.rollNumber.message}</p>
                )}
              </div>
            </div>

            <div>
              <label className="cc-label" htmlFor="email">
                College Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="name@campuscart.edu.in"
                className="cc-input"
                {...register('email', {
                  required: 'College email is required',
                  pattern: {
                    value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                    message: 'Enter a valid email address',
                  },
                })}
              />
              {errors.email && <p className="mt-1 text-xs text-red-500">{errors.email.message}</p>}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="cc-label" htmlFor="branch">
                  Branch
                </label>
                <select id="branch" className="cc-input" {...register('branch', { required: true })}>
                  {ENGINEERING_BRANCHES.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="cc-label" htmlFor="academicYear">
                  Academic Year
                </label>
                <select
                  id="academicYear"
                  className="cc-input"
                  {...register('academicYear', { required: true })}
                >
                  {ACADEMIC_YEARS.map((yr) => (
                    <option key={yr} value={yr}>
                      {yr}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="cc-label" htmlFor="password">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Minimum 8 characters"
                  className="cc-input pr-11"
                  {...register('password', {
                    required: 'Password is required',
                    minLength: { value: 8, message: 'Password must be at least 8 characters' },
                  })}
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

              {/* Password Strength Meter */}
              <div className="mt-2">
                <div className="flex gap-1.5">
                  {[1, 2, 3, 4, 5].map((lvl) => (
                    <div
                      key={lvl}
                      className={`h-1.5 flex-1 rounded-full transition-colors ${
                        lvl <= strength.score ? strength.color : 'bg-slate-200 dark:bg-slate-700'
                      }`}
                    />
                  ))}
                </div>
                <p className="mt-1 text-xs text-brand-muted">
                  Strength: <span className="font-semibold">{strength.label}</span>
                </p>
              </div>
            </div>

            <div>
              <label className="cc-label" htmlFor="confirmPassword">
                Confirm Password
              </label>
              <div className="relative">
                <input
                  id="confirmPassword"
                  type={showConfirm ? 'text' : 'password'}
                  placeholder="Re-enter your password"
                  className="cc-input pr-11"
                  {...register('confirmPassword', {
                    required: 'Please confirm your password',
                    validate: (val) => val === passwordVal || 'Passwords do not match',
                  })}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm(!showConfirm)}
                  aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-brand-muted hover:text-brand-navy"
                >
                  {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.confirmPassword && (
                <p className="mt-1 text-xs text-red-500">{errors.confirmPassword.message}</p>
              )}
            </div>

            <div className="flex items-start gap-2 rounded-xl bg-emerald-50/80 p-3 text-xs text-brand-dark dark:bg-emerald-950/40 dark:text-emerald-300">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-primary" />
              <span>
                Student accounts use secure bcrypt hashing and HTTP-only session cookies.
                Administrator access cannot be registered publicly.
              </span>
            </div>

            <Button type="submit" variant="primary" size="lg" loading={submitting} className="w-full">
              Create Student Account
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-brand-muted dark:text-slate-400">
            Already have a student account?{' '}
            <Link to="/login" className="font-semibold text-brand-primary hover:underline">
              Sign in here
            </Link>
          </p>
        </div>
      </div>
    </MainLayout>
  );
}
