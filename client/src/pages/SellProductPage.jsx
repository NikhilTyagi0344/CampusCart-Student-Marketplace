import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import DashboardLayout from '../layouts/DashboardLayout';
import ProductForm from '../components/products/ProductForm';
import api from '../services/api';

export default function SellProductPage() {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);

  // Serialize form fields and binary image Files as multipart/form-data for Multer disk storage
  const handleCreate = async (values, images) => {
    setSubmitting(true);
    try {
      const formData = new FormData();
      Object.entries(values).forEach(([key, val]) => {
        formData.append(key, val);
      });
      images.forEach((img) => {
        if (img.file) {
          formData.append('images', img.file);
        }
      });

      const { data } = await api.post('/products', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      toast.success(data.message || 'Product listed!');
      navigate(
        values.status === 'draft' ? '/dashboard/listings' : `/products/${data.product._id}`
      );
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not create listing');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout
      title="Sell an Item"
      subtitle="List textbooks, electronics, cycles, or hostel gear for fellow students."
    >
      <ProductForm onSubmitForm={handleCreate} submitting={submitting} submitLabel="Publish Listing" />
    </DashboardLayout>
  );
}
