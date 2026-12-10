import { useEffect, useState } from 'react';
import type { Booking } from '../types';
import * as bookingsApi from '../api/bookings';
import { extractErrorMessage } from '../api/client';
import { formatCurrency, formatDateTime, isPast } from '../utils/format';

export const MyBookingsPage = () => {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await bookingsApi.myBookings();
      setBookings(data);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCancel = async (id: string) => {
    setCancellingId(id);
    setError(null);
    try {
      await bookingsApi.cancelBooking(id);
      await load();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="text-2xl font-bold text-slate-900">My Bookings</h1>
      <p className="text-sm text-slate-500">Everything you&apos;ve booked, past and upcoming.</p>

      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}

      {loading ? (
        <p className="mt-6 text-sm text-slate-500">Loading bookings...</p>
      ) : bookings.length === 0 ? (
        <p className="mt-6 text-sm text-slate-500">You haven&apos;t booked any events yet.</p>
      ) : (
        <div className="mt-6 space-y-3">
          {bookings.map((booking) => {
            const canCancel = booking.status === 'CONFIRMED' && !isPast(booking.event.dateTime);
            return (
              <div
                key={booking.id}
                className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-slate-900">{booking.event.name}</h3>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        booking.status === 'CONFIRMED'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {booking.status}
                    </span>
                  </div>
                  <p className="text-sm text-slate-500">
                    {booking.event.venue} &middot; {formatDateTime(booking.event.dateTime)}
                  </p>
                  <p className="mt-1 text-sm text-slate-600">
                    {booking.tickets} ticket{booking.tickets > 1 ? 's' : ''} &middot;{' '}
                    {formatCurrency(booking.totalPrice)} total
                  </p>
                  <p className="text-xs text-slate-400">Booked {formatDateTime(booking.bookedAt)}</p>
                </div>

                {canCancel && (
                  <button
                    onClick={() => handleCancel(booking.id)}
                    disabled={cancellingId === booking.id}
                    className="shrink-0 rounded-md border border-red-300 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                  >
                    {cancellingId === booking.id ? 'Cancelling...' : 'Cancel'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
