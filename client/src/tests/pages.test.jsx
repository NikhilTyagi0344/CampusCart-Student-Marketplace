import { MemoryRouter } from 'react-router-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import AboutUsPage from '../pages/AboutUsPage';
import HelpFaqPage from '../pages/HelpFaqPage';
import SafetyGuidelinesPage from '../pages/SafetyGuidelinesPage';
import NotFoundPage from '../pages/NotFoundPage';

describe('CampusCart Static & Support Pages', () => {
  it('renders AboutUsPage with marketplace value propositions', () => {
    render(
      <MemoryRouter>
        <AboutUsPage />
      </MemoryRouter>
    );
    expect(
      screen.getByRole('heading', { level: 1, name: 'Buy Smart. Sell Easy. Stay Connected.' })
    ).toBeInTheDocument();
    expect(screen.getByText('Peer-to-Peer Campus Trust')).toBeInTheDocument();
  });

  it('filters HelpFaqPage topics dynamically as student types', () => {
    render(
      <MemoryRouter>
        <HelpFaqPage />
      </MemoryRouter>
    );
    const searchInput = screen.getByPlaceholderText('Search help topics...');
    fireEvent.change(searchInput, { target: { value: 'offer' } });
    expect(screen.getByText('How does Make an Offer work?')).toBeInTheDocument();
  });

  it('renders SafetyGuidelinesPage with verified pickup zones', () => {
    render(
      <MemoryRouter>
        <SafetyGuidelinesPage />
      </MemoryRouter>
    );
    expect(
      screen.getByRole('heading', { level: 1, name: 'Campus Safety Guidelines' })
    ).toBeInTheDocument();
    expect(screen.getByText('Main Library Steps')).toBeInTheDocument();
  });

  it('renders custom 404 NotFoundPage with navigation links', () => {
    render(
      <MemoryRouter>
        <NotFoundPage />
      </MemoryRouter>
    );
    expect(screen.getByText('404')).toBeInTheDocument();
    expect(screen.getByText('Back to Home').closest('a')).toHaveAttribute('href', '/');
  });
});
