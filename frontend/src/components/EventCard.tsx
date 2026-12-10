import { useState } from 'react';
import type { Event } from '../types';
import { CATEGORY_STYLES, formatCurrency, formatDateTime, isPast } from '../utils/format';
import { BookingModal } from './BookingModal';

interface Props {
  event: Event;
  onBooked: () => void;
}

export const EventCard = ({ event, onBooked }: Props) => {
  const [showBooking, setShowBooking] = useState(false);
  const soldOut = event.seatsAvailable <= 0;
  const started = isPast(event.dateTime);
  const disabled = soldOut || started;

  return (
    <>
      <div className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-base font-semibold text-slate-900">{event.name}</h3>
          <span
            className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
              CATEGORY_STYLES[event.category] ?? 'bg-slate-100 text-slate-700'
            }`}
          >
            {event.category}
          </span>
        </div>

        <p className="mt-1 text-sm text-slate-500">{event.venue}</p>
        <p className="mt-2 text-sm text-slate-600">{formatDateTime(event.dateTime)}</p>

        <div className="mt-4 flex items-center justify-between">
          <span className="text-lg font-bold text-brand-700">{formatCurrency(event.ticketPrice)}</span>
          <span className={`text-sm ${soldOut ? 'font-semibold text-red-600' : 'text-slate-500'}`}>
            {soldOut ? 'Sold out' : `${event.seatsAvailable} seats left`}
          </span>
        </div>

        <button
          onClick={() => setShowBooking(true)}
          disabled={disabled}
          className="mt-4 w-full rounded-md bg-brand-600 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
        >
          {started ? 'Event started' : soldOut ? 'Sold out' : 'Book'}
        </button>
      </div>

      {showBooking && (
        <BookingModal
          event={event}
          onClose={() => setShowBooking(false)}
          onBooked={() => {
            setShowBooking(false);
            onBooked();
          }}
        />
      )}
    </>
  );
};
