import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import type { Event } from '../types';
import * as eventsApi from '../api/events';
import { extractErrorMessage } from '../api/client';
import { formatCurrency, formatDateTime } from '../utils/format';

const CATEGORIES = ['concert', 'conference', 'sports', 'theatre'];

const emptyForm = {
  eventCode: '',
  name: '',
  venue: '',
  category: 'concert',
  dateTime: '',
  ticketPrice: '',
  seatsAvailable: '',
};

export const AdminEventsPage = () => {
  const [events, setEvents] = useState<Event[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [addSeatsFor, setAddSeatsFor] = useState<string | null>(null);
  const [addSeatsValue, setAddSeatsValue] = useState('');

  const load = async () => {
    try {
      const data = await eventsApi.listEvents();
      setEvents(data);
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  useEffect(() => {
    load();
  }, []);

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    const payload = {
      eventCode: form.eventCode,
      name: form.name,
      venue: form.venue,
      category: form.category,
      dateTime: new Date(form.dateTime).toISOString(),
      ticketPrice: Number(form.ticketPrice),
      seatsAvailable: Number(form.seatsAvailable),
    };

    try {
      if (editingId) {
        await eventsApi.updateEvent(editingId, payload);
        setSuccess('Event updated.');
      } else {
        await eventsApi.createEvent(payload);
        setSuccess('Event created.');
      }
      resetForm();
      await load();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleEdit = (event: Event) => {
    setEditingId(event.id);
    setForm({
      eventCode: event.eventCode,
      name: event.name,
      venue: event.venue,
      category: event.category,
      dateTime: event.dateTime.slice(0, 16),
      ticketPrice: String(event.ticketPrice),
      seatsAvailable: String(event.seatsAvailable),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id: string) => {
    setError(null);
    try {
      await eventsApi.deleteEvent(id);
      await load();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleAddSeats = async (id: string) => {
    setError(null);
    try {
      await eventsApi.addSeats(id, Number(addSeatsValue));
      setAddSeatsFor(null);
      setAddSeatsValue('');
      await load();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="text-2xl font-bold text-slate-900">Manage Events</h1>
      <p className="text-sm text-slate-500">Create, update, delete events, and add more seats.</p>

      <form
        onSubmit={handleSubmit}
        className="mt-6 grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-2 lg:grid-cols-3"
      >
        <input
          placeholder="Event code"
          value={form.eventCode}
          onChange={(e) => setForm({ ...form, eventCode: e.target.value })}
          required
          className="rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
        />
        <input
          placeholder="Name"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          required
          className="rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
        />
        <input
          placeholder="Venue"
          value={form.venue}
          onChange={(e) => setForm({ ...form, venue: e.target.value })}
          required
          className="rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
        />
        <select
          value={form.category}
          onChange={(e) => setForm({ ...form, category: e.target.value })}
          className="rounded-md border border-slate-300 px-3 py-2 text-sm capitalize focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <input
          type="datetime-local"
          value={form.dateTime}
          onChange={(e) => setForm({ ...form, dateTime: e.target.value })}
          required
          className="rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
        />
        <input
          type="number"
          step="0.01"
          placeholder="Ticket price"
          value={form.ticketPrice}
          onChange={(e) => setForm({ ...form, ticketPrice: e.target.value })}
          required
          className="rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
        />
        <input
          type="number"
          placeholder="Seats available"
          value={form.seatsAvailable}
          onChange={(e) => setForm({ ...form, seatsAvailable: e.target.value })}
          required
          className="rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
        />

        <div className="col-span-full flex gap-2">
          <button
            type="submit"
            className="rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
          >
            {editingId ? 'Save changes' : 'Create event'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel edit
            </button>
          )}
        </div>
      </form>

      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
      {success && <p className="mt-4 text-sm text-emerald-600">{success}</p>}

      <div className="mt-8 overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Event</th>
              <th className="px-4 py-3">Venue</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Seats</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {events.map((event) => (
              <tr key={event.id}>
                <td className="px-4 py-3 font-medium text-slate-900">
                  {event.name}
                  <div className="text-xs font-normal text-slate-400">{event.eventCode}</div>
                </td>
                <td className="px-4 py-3 text-slate-600">{event.venue}</td>
                <td className="px-4 py-3 text-slate-600">{formatDateTime(event.dateTime)}</td>
                <td className="px-4 py-3 text-slate-600">{formatCurrency(event.ticketPrice)}</td>
                <td className="px-4 py-3 text-slate-600">{event.seatsAvailable}</td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => handleEdit(event)}
                      className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(event.id)}
                      className="rounded-md border border-red-300 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                    >
                      Delete
                    </button>
                    {addSeatsFor === event.id ? (
                      <span className="flex items-center gap-1">
                        <input
                          type="number"
                          value={addSeatsValue}
                          onChange={(e) => setAddSeatsValue(e.target.value)}
                          placeholder="Seats"
                          className="w-20 rounded-md border border-slate-300 px-2 py-1 text-xs"
                        />
                        <button
                          onClick={() => handleAddSeats(event.id)}
                          className="rounded-md bg-brand-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-brand-700"
                        >
                          Add
                        </button>
                      </span>
                    ) : (
                      <button
                        onClick={() => setAddSeatsFor(event.id)}
                        className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        + Seats
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {events.length === 0 && <p className="p-4 text-sm text-slate-500">No events yet.</p>}
      </div>
    </div>
  );
};
