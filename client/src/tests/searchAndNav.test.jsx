import { MemoryRouter } from 'react-router-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import SearchBar from '../components/products/SearchBar';
import MobileBottomNav from '../layouts/MobileBottomNav';
import Footer from '../layouts/Footer';

vi.mock('../services/api', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    default: {
      get: vi.fn().mockResolvedValue({ data: { suggestions: [], categories: [], searchHistory: [] } }),
      delete: vi.fn().mockResolvedValue({ data: {} }),
    },
  };
});

describe('SearchBar, MobileBottomNav, and Footer Navigation', () => {
  it('submits trimmed search keyword through onSearchSubmit callback', () => {
    const onSearchSubmit = vi.fn();
    render(
      <MemoryRouter>
        <SearchBar onSearchSubmit={onSearchSubmit} />
      </MemoryRouter>
    );
    const input = screen.getByLabelText('Search marketplace products');
    fireEvent.change(input, { target: { value: '  Casio 991EX  ' } });
    fireEvent.submit(input.closest('form'));
    expect(onSearchSubmit).toHaveBeenCalledWith('Casio 991EX');
  });

  it('renders MobileBottomNav with all 5 mobile destinations', () => {
    render(
      <MemoryRouter>
        <MobileBottomNav />
      </MemoryRouter>
    );
    expect(screen.getByText('Home').closest('a')).toHaveAttribute('href', '/');
    expect(screen.getByText('Explore').closest('a')).toHaveAttribute('href', '/explore');
    expect(screen.getByText('Sell').closest('a')).toHaveAttribute('href', '/sell');
    expect(screen.getByText('Messages').closest('a')).toHaveAttribute('href', '/messages');
    expect(screen.getByText('Dashboard').closest('a')).toHaveAttribute('href', '/dashboard');
  });

  it('renders Footer with student portal, safety, and category links', () => {
    render(
      <MemoryRouter>
        <Footer />
      </MemoryRouter>
    );
    expect(screen.getByText('Campus Safety Guidelines').closest('a')).toHaveAttribute(
      'href',
      '/safety'
    );
    expect(screen.getByText('Administrator Login').closest('a')).toHaveAttribute(
      'href',
      '/admin/login'
    );
  });
});
