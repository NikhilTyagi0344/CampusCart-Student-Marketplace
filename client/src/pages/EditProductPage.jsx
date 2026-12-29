import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import DashboardLayout from '../layouts/DashboardLayout';
import ProductForm from '../components/products/ProductForm';
import api from '../services/api';

export default function EditProductPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api
      .get(`/products/${id}`)
      .then((res) => {
        setProduct(res.data.product);
        setLoading(false);
      })
      .catch(() => {
        toast.error('Listing not found');
        navigate('/dashboard/listings');
      });
  }, [id, navigate]);

  const handleUpdate = async (values, images) => {
    setSubmitting(true);
    try {
      const formData = new FormData();
      Object.entries(values).forEach(([key, val]) => {
        formData.append(key, val);
      });

      // Send retained existing image URLs in their user-reordered sequence alongside new File uploads
      const retainedExisting = images.filter((i) => i.isExisting).map((i) => i.url);
      formData.append('existingImages', JSON.stringify(retainedExisting));

      images.forEach((img) => {
        if (!img.isExisting && img.file) {
          formData.append('images', img.file);
        }
      });

      const { data } = await api.put(`/products/${id}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      toast.success(data.message || 'Listing updated!');
      navigate(`/products/${id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update listing');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout title="Edit Listing" subtitle="Update price, condition, or photos.">
      {loading ? (
        <div className="cc-card h-72 animate-pulse p-6" />
      ) : (
        <ProductForm
          initialData={product}
          onSubmitForm={handleUpdate}
          submitting={submitting}
          submitLabel="Save Changes"
        />
      )}
    </DashboardLayout>
  );
}
