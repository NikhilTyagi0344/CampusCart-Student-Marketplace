import { MemoryRouter } from 'react-router-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ConditionBadge, StatusBadge } from '../components/common/Badge';
import ConfirmDialog from '../components/common/ConfirmDialog';
import Pagination from '../components/common/Pagination';
import EmptyState from '../components/common/EmptyState';

describe('CampusCart Shared UI Controls', () => {
  it('renders ConditionBadge and StatusBadge labels properly', () => {
    render(
      <div>
        <ConditionBadge condition="Like New" />
        <StatusBadge status="Ready for Pickup" />
        <StatusBadge status="available" />
      </div>
    );
    expect(screen.getByText('Like New')).toBeInTheDocument();
    expect(screen.getByText('Ready for Pickup')).toBeInTheDocument();
    expect(screen.getByText('Available')).toBeInTheDocument();
  });

  it('invokes confirm and cancel callbacks in ConfirmDialog', () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(
      <ConfirmDialog
        open
        title="Delete Listing"
        message="Confirm deletion?"
        confirmLabel="Yes Delete"
        onConfirm={onConfirm}
        onCancel={onCancel}
      />
    );
    fireEvent.click(screen.getByText('Yes Delete'));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByText('Cancel'));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('handles Pagination page navigation cleanly', () => {
    const onPageChange = vi.fn();
    render(<Pagination page={2} pages={5} onPageChange={onPageChange} />);
    fireEvent.click(screen.getByText('3'));
    expect(onPageChange).toHaveBeenCalledWith(3);
  });

  it('renders EmptyState with action button link', () => {
    render(
      <MemoryRouter>
        <EmptyState
          variant="cart"
          title="Cart is empty"
          description="Browse deals."
          actionLabel="Explore Now"
          actionTo="/explore"
        />
      </MemoryRouter>
    );
    expect(screen.getByText('Cart is empty')).toBeInTheDocument();
    expect(screen.getByText('Explore Now').closest('a')).toHaveAttribute('href', '/explore');
  });
});
