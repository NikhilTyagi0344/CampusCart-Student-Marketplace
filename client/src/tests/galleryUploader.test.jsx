import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import ProductImageGallery from '../components/products/ProductImageGallery';
import DragDropImageUploader from '../components/products/DragDropImageUploader';

describe('ProductImageGallery & DragDropImageUploader', () => {
  it('switches active carousel image when thumbnail is clicked and opens zoom lightbox', () => {
    const imgs = [
      { url: '/uploads/seed/prod-09-casio-991ex.png' },
      { url: '/uploads/seed/prod-10-casio-991cw.png' },
    ];
    render(<ProductImageGallery images={imgs} title="Casio Calculator" />);

    const thumb2 = screen.getByAltText('Casio Calculator thumbnail 2');
    fireEvent.click(thumb2);
    expect(screen.getByAltText('Casio Calculator image 2')).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText('Open full-size image zoom'));
    expect(screen.getByLabelText('Close zoom preview')).toBeInTheDocument();
  });

  it('reorders and deletes existing images in DragDropImageUploader', () => {
    const onChange = vi.fn();
    const imgs = [
      { id: 'img-1', url: '/uploads/seed/prod-01.png', isExisting: true },
      { id: 'img-2', url: '/uploads/seed/prod-02.png', isExisting: true },
    ];
    render(<DragDropImageUploader images={imgs} onChange={onChange} />);

    // Move second photo left to make it Cover Photo
    const moveLeftButtons = screen.getAllByLabelText('Move photo left');
    fireEvent.click(moveLeftButtons[1]);
    expect(onChange).toHaveBeenCalledWith([imgs[1], imgs[0]]);

    // Remove first photo
    const removeButtons = screen.getAllByLabelText('Remove photo');
    fireEvent.click(removeButtons[0]);
    expect(onChange).toHaveBeenCalledWith([imgs[1]]);
  });
});
