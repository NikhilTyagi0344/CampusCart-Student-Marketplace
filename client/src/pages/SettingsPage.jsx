import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Bell, Eye, EyeOff, KeyRound, Moon, Sun } from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../layouts/DashboardLayout';
import Button from '../components/common/Button';
import useThemeStore from '../store/useThemeStore';
import useAuthStore from '../store/useAuthStore';
import api from '../services/api';
import { evaluatePasswordStrength } from '../utils/formatters';

export default function SettingsPage() {
  const { theme, toggleTheme } = useThemeStore();
  const { user, updateUser } = useAuthStore();
  const [prefs, setPrefs] = useState(
    user?.notificationPreferences || {
      priceDrops: true,
      orderUpdates: true,
      messages: true,
      offers: true,
    }
  );
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm();

  const newPw = watch('newPassword', '');
  const strength = evaluatePasswordStrength(newPw);

  const handleSavePrefs = async () => {
    setSavingPrefs(true);
    try {
      const { data } = await api.put('/auth/profile', { notificationPreferences: prefs });
      updateUser(data.user);
      toast.success('Notification preferences updated!');
    } catch {
      toast.error('Failed to save preferences');
    } finally {
      setSavingPrefs(false);
    }
  };

  const handlePasswordChange = async (values) => {
    setChangingPassword(true);
    try {
      await api.put('/auth/change-password', values);
      toast.success('Password updated successfully!');
      reset();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Password change failed');
    } finally {
      setChangingPassword(false);
    }
  };

  return (
    <DashboardLayout
      title="Settings"
      subtitle="Manage appearance, alert preferences, and account password security."
    >
      <div className="max-w-2xl space-y-6">
        {/* Theme Card */}
        <div className="cc-card flex items-center justify-between p-6">
          <div>
            <h2 className="font-heading text-base font-bold text-brand-navy dark:text-white">
              Appearance Mode
            </h2>
            <p className="text-xs text-brand-muted">
              Switch between crisp Daylight Emerald and comfortable Dark Slate mode.
            </p>
          </div>
          <Button variant="outline" onClick={toggleTheme}>
            {theme === 'dark' ? (
              <>
                <Sun className="h-4 w-4 text-amber-400" />
                Light Mode
              </>
            ) : (
              <>
                <Moon className="h-4 w-4" />
                Dark Mode
              </>
            )}
          </Button>
        </div>

        {/* Notification Preferences */}
        <div className="cc-card p-6">
          <h2 className="flex items-center gap-2 font-heading text-base font-bold text-brand-navy dark:text-white">
            <Bell className="h-4 w-4 text-brand-primary" />
            Notification Alerts
          </h2>
          <div className="mt-4 space-y-3">
            {[
              { key: 'orderUpdates', label: 'Order acceptance, ready-for-pickup & completion alerts' },
              { key: 'offers', label: 'New price offers and seller counteroffer notifications' },
              { key: 'messages', label: 'Real-time buyer and seller chat alerts' },
              { key: 'priceDrops', label: 'Wishlist item price reduction alerts' },
            ].map((item) => (
              <label
                key={item.key}
                className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 p-3 text-sm dark:border-slate-800"
              >
                <span className="text-brand-navy dark:text-slate-200">{item.label}</span>
                <input
                  type="checkbox"
                  checked={Boolean(prefs[item.key])}
                  onChange={(e) => setPrefs({ ...prefs, [item.key]: e.target.checked })}
                  className="h-4 w-4 rounded text-brand-primary focus:ring-emerald-500"
                />
              </label>
            ))}
          </div>
          <div className="mt-4 flex justify-end">
            <Button variant="secondary" loading={savingPrefs} onClick={handleSavePrefs}>
              Save Preferences
            </Button>
          </div>
        </div>

        {/* Change Password */}
        <div className="cc-card p-6">
          <h2 className="flex items-center gap-2 font-heading text-base font-bold text-brand-navy dark:text-white">
            <KeyRound className="h-4 w-4 text-brand-primary" />
            Change Password
          </h2>
          <form onSubmit={handleSubmit(handlePasswordChange)} className="mt-4 space-y-4">
            <div>
              <label className="cc-label" htmlFor="cur-pw">
                Current Password
              </label>
              <div className="relative">
                <input
                  id="cur-pw"
                  type={showCurrent ? 'text' : 'password'}
                  className="cc-input pr-11"
                  {...register('currentPassword', { required: 'Current password is required' })}
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent(!showCurrent)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-brand-muted"
                >
                  {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.currentPassword && (
                <p className="mt-1 text-xs text-red-500">{errors.currentPassword.message}</p>
              )}
            </div>

            <div>
              <label className="cc-label" htmlFor="new-pw">
                New Password
              </label>
              <div className="relative">
                <input
                  id="new-pw"
                  type={showNew ? 'text' : 'password'}
                  className="cc-input pr-11"
                  {...register('newPassword', {
                    required: 'New password is required',
                    minLength: { value: 8, message: 'Must be at least 8 characters' },
                  })}
                />
                <button
                  type="button"
                  onClick={() => setShowNew(!showNew)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-brand-muted"
                >
                  {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <p className="mt-1 text-xs text-brand-muted">
                Strength: <span className="font-semibold">{strength.label}</span>
              </p>
              {errors.newPassword && (
                <p className="mt-1 text-xs text-red-500">{errors.newPassword.message}</p>
              )}
            </div>

            <div>
              <label className="cc-label" htmlFor="conf-new-pw">
                Confirm New Password
              </label>
              <input
                id="conf-new-pw"
                type="password"
                className="cc-input"
                {...register('confirmNewPassword', {
                  required: 'Please confirm your new password',
                  validate: (v) => v === newPw || 'Passwords do not match',
                })}
              />
              {errors.confirmNewPassword && (
                <p className="mt-1 text-xs text-red-500">{errors.confirmNewPassword.message}</p>
              )}
            </div>

            <Button type="submit" variant="primary" loading={changingPassword}>
              Update Password
            </Button>
          </form>
        </div>
      </div>
    </DashboardLayout>
  );
}
