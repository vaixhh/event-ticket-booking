import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { EventCard } from '../components/EventCard';
import type { EventItem } from '../types';

const baseEvent: EventItem = {
  id: 'evt-1',
  eventCode: 'CONC-01',
  name: 'Synthwave Live',
  venue: 'Main Arena',
  category: 'concert',
  eventDateTime: new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString(),
  ticketPrice: 1200,
  seatsAvailable: 25,
};

describe('EventCard', () => {
  it('enables the Book button for an upcoming event with available seats', () => {
    render(<EventCard event={baseEvent} onBookClick={vi.fn()} />);

    const bookButton = screen.getByRole('button', { name: /book/i });
    expect(bookButton).toBeEnabled();
  });

  it('disables the Book button when the event is sold out', () => {
    render(<EventCard event={{ ...baseEvent, seatsAvailable: 0 }} onBookClick={vi.fn()} />);

    const bookButton = screen.getByRole('button', { name: /sold out/i });
    expect(bookButton).toBeDisabled();
  });

  it('disables the Book button when the event has already started', () => {
    const pastIso = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    render(<EventCard event={{ ...baseEvent, eventDateTime: pastIso }} onBookClick={vi.fn()} />);

    const bookButton = screen.getByRole('button', { name: /started/i });
    expect(bookButton).toBeDisabled();
  });
});
