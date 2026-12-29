import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Camera } from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../layouts/DashboardLayout';
import Button from '../components/common/Button';
import useAuthStore from '../store/useAuthStore';
import api from '../services/api';
import { ACADEMIC_YEARS, ENGINEERING_BRANCHES } from '../utils/categoryIcons';
import { getAssetUrl } from '../utils/formatters';

export default function EditProfilePage() {
  const navigate = useNavigate();
  const { user, updateUser } = useAuthStore();
  const fileInputRef = useRef(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [saving, setSaving] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    defaultValues: {
      fullName: user?.fullName || '',
      branch: user?.branch || ENGINEERING_BRANCHES[0],
      academicYear: user?.academicYear || '2nd Year',
      hostelOrBlock: user?.hostelOrBlock || '',
      phone: user?.phone || '',
      bio: user?.bio || '',
    },
  });

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('avatar', file);
    setUploadingAvatar(true);
    try {
      const { data } = await api.post('/auth/avatar', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      updateUser(data.user);
      toast.success('Profile picture updated!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Avatar upload failed');
    } finally {
      setUploadingAvatar(false);
      e.target.value = '';
    }
  };

  const onSubmit = async (values) => {
    setSaving(true);
    try {
      const { data } = await api.put('/auth/profile', values);
      updateUser(data.user);
      toast.success('Profile saved!');
      navigate('/profile');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout title="Edit Profile" subtitle="Update your avatar, branch, and hostel info.">
      <div className="cc-card max-w-2xl p-6 sm:p-8">
        {/* Avatar Upload */}
        <div className="flex flex-wrap items-center gap-5 border-b border-slate-100 pb-6 dark:border-slate-800">
          {user?.avatar ? (
            <img
              src={getAssetUrl(user.avatar)}
              alt={user.fullName}
              className="h-20 w-20 rounded-2xl object-cover"
            />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-brand-primary font-heading text-2xl font-extrabold text-white">
              {user?.fullName?.[0]}
            </div>
          )}

          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={handleAvatarChange}
            />
            <Button
              type="button"
              variant="secondary"
              loading={uploadingAvatar}
              onClick={() => fileInputRef.current?.click()}
            >
              <Camera className="h-4 w-4" />
              Upload Profile Photo
            </Button>
            <p className="mt-1.5 text-xs text-brand-muted">JPG, PNG, or WEBP up to 5 MB.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <div>
            <label className="cc-label" htmlFor="edit-name">
              Full Name
            </label>
            <input
              id="edit-name"
              type="text"
              className="cc-input"
              {...register('fullName', { required: 'Full name is required' })}
            />
            {errors.fullName && (
              <p className="mt-1 text-xs text-red-500">{errors.fullName.message}</p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="cc-label" htmlFor="edit-branch">
                Branch
              </label>
              <select id="edit-branch" className="cc-input" {...register('branch')}>
                {ENGINEERING_BRANCHES.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="cc-label" htmlFor="edit-year">
                Academic Year
              </label>
              <select id="edit-year" className="cc-input" {...register('academicYear')}>
                {ACADEMIC_YEARS.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="cc-label" htmlFor="edit-hostel">
                Hostel / Campus Block
              </label>
              <input
                id="edit-hostel"
                type="text"
                placeholder="e.g. Boys Hostel A-204"
                className="cc-input"
                {...register('hostelOrBlock')}
              />
            </div>
            <div>
              <label className="cc-label" htmlFor="edit-phone">
                Campus Phone (Optional)
              </label>
              <input
                id="edit-phone"
                type="text"
                placeholder="+91 98765 XXXXX"
                className="cc-input"
                {...register('phone')}
              />
            </div>
          </div>

          <div>
            <label className="cc-label" htmlFor="edit-bio">
              Bio
            </label>
            <textarea
              id="edit-bio"
              rows={3}
              placeholder="Tell fellow students what you trade or your campus club..."
              className="cc-input"
              {...register('bio')}
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => navigate('/profile')}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              Save Profile Changes
            </Button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}
