import { CalendarClock, MapPin, Ticket, XCircle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { apiClient } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { BookingItem } from '../types';
import { formatCurrency, formatDateTime } from '../utils/formatters';

export function MyBookingsPage() {
  const { token } = useAuth();
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const { bookings: list } = await apiClient.getMyBookings(token);
      setBookings(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load your bookings.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  const handleCancel = async (bookingId: string) => {
    if (!token) return;
    setCancellingId(bookingId);
    setError(null);
    try {
      const { booking: updated } = await apiClient.cancelBooking(token, bookingId);
      setBookings((prev) => prev.map((b) => (b.id === bookingId ? updated : b)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not cancel booking.');
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white sm:text-3xl">My Bookings</h1>
          <p className="mt-1 text-sm text-slate-400">
            Track your confirmed tickets and manage upcoming cancellations.
          </p>
        </div>
      </div>

      {error && (
        <div className="mt-5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          {error}
        </div>
      )}

      <section className="mt-6 space-y-4">
        {loading ? (
          <div className="space-y-3">
            {[1, 2].map((n) => (
              <div
                key={n}
                className="h-32 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/50"
              />
            ))}
          </div>
        ) : bookings.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-12 text-center">
            <Ticket className="mx-auto h-10 w-10 text-slate-600" />
            <p className="mt-3 text-base font-medium text-slate-300">No bookings yet</p>
            <p className="mt-1 text-sm text-slate-500">
              Head over to the Events page to reserve seats for an upcoming event.
            </p>
          </div>
        ) : (
          bookings.map((booking) => {
            const eventStart = booking.event?.eventDateTime
              ? new Date(booking.event.eventDateTime)
              : null;
            const canCancel =
              booking.status === 'confirmed' && eventStart !== null && eventStart > new Date();

            return (
              <article
                key={booking.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/75 p-5 sm:flex-row sm:items-center"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                        booking.status === 'confirmed'
                          ? 'border border-emerald-500/30 bg-emerald-500/15 text-emerald-300'
                          : 'border border-slate-700 bg-slate-800 text-slate-400'
                      }`}
                    >
                      {booking.status}
                    </span>
                    {booking.event?.eventCode && (
                      <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-xs text-slate-400">
                        {booking.event.eventCode}
                      </span>
                    )}
                    <span className="text-xs text-slate-500">
                      Booked {formatDateTime(booking.bookedAt)}
                    </span>
                  </div>

                  <h2 className="text-lg font-bold text-white">
                    {booking.event?.name ?? `Event #${booking.eventId}`}
                  </h2>

                  {booking.event && (
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-300">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-indigo-400" />
                        {booking.event.venue}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarClock className="h-3.5 w-3.5 text-indigo-400" />
                        {formatDateTime(booking.event.eventDateTime)}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between gap-6 border-t border-slate-800 pt-3 sm:border-t-0 sm:pt-0">
                  <div className="text-left sm:text-right">
                    <p className="text-xs text-slate-400">
                      {booking.tickets} ticket{booking.tickets > 1 ? 's' : ''}
                    </p>
                    <p className="text-xl font-bold text-white">
                      {formatCurrency(booking.totalPrice)}
                    </p>
                  </div>

                  {canCancel && (
                    <button
                      type="button"
                      disabled={cancellingId === booking.id}
                      onClick={() => handleCancel(booking.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
                    >
                      <XCircle className="h-4 w-4" />
                      {cancellingId === booking.id ? 'Cancelling...' : 'Cancel'}
                    </button>
                  )}
                </div>
              </article>
            );
          })
        )}
      </section>
    </main>
  );
}
