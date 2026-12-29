import { MemoryRouter } from 'react-router-dom';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import BrandLogo from '../components/brand/BrandLogo';
import ProductCard from '../components/products/ProductCard';
import RatingStars from '../components/common/RatingStars';

const SAMPLE_PRODUCT = {
  _id: 'prod123',
  title: 'Casio fx-991EX ClassWiz Scientific Calculator',
  description: 'Clean university-approved calculator',
  categoryName: 'Scientific Calculators',
  originalPrice: 1595,
  sellingPrice: 890,
  discountPercent: 44,
  condition: 'Like New',
  pickupLocation: 'Main Library Steps',
  isNegotiable: true,
  status: 'available',
  images: [{ url: '/uploads/seed/prod-09-casio-991ex.png' }],
  seller: {
    _id: 'seller123',
    fullName: 'Aarav Sharma',
    ratingAverage: 4.8,
    ratingCount: 5,
  },
};

describe('CampusCart Core UI Components', () => {
  it('renders custom BrandLogo with shopping bag graduation cap and tagline', () => {
    render(
      <MemoryRouter>
        <BrandLogo showTagline />
      </MemoryRouter>
    );
    expect(screen.getByText(/Campus/i)).toBeInTheDocument();
    expect(screen.getByText('Buy Smart. Sell Easy. Stay Connected.')).toBeInTheDocument();
  });

  it('renders ProductCard with INR price, discount badge, condition, and pickup location', () => {
    render(
      <MemoryRouter>
        <ProductCard product={SAMPLE_PRODUCT} />
      </MemoryRouter>
    );
    expect(screen.getByText('Casio fx-991EX ClassWiz Scientific Calculator')).toBeInTheDocument();
    expect(screen.getByText('₹890')).toBeInTheDocument();
    expect(screen.getByText('-44% OFF')).toBeInTheDocument();
    expect(screen.getByText('Like New')).toBeInTheDocument();
    expect(screen.getByText('Main Library Steps')).toBeInTheDocument();
  });

  it('renders RatingStars with average and count', () => {
    render(<RatingStars rating={4.8} count={5} />);
    expect(screen.getByText('4.8 (5)')).toBeInTheDocument();
  });
});
