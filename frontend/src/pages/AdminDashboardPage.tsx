import { Edit3, Plus, PlusCircle, Trash2, X } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { apiClient, type EventPayload } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { EventItem } from '../types';
import { formatCurrency, formatDateTime, toDateTimeLocalInput } from '../utils/formatters';

interface EventFormState {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  eventDateTime: string;
  ticketPrice: string;
  seatsAvailable: string;
}

const emptyForm: EventFormState = {
  eventCode: '',
  name: '',
  venue: '',
  category: 'concert',
  eventDateTime: '',
  ticketPrice: '',
  seatsAvailable: '',
};

export function AdminDashboardPage() {
  const { token } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [formState, setFormState] = useState<EventFormState>(emptyForm);
  const [saving, setSaving] = useState(false);

  const [seatTarget, setSeatTarget] = useState<EventItem | null>(null);
  const [seatsToAdd, setSeatsToAdd] = useState('25');

  const loadAllEvents = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const { events: all } = await apiClient.searchEvents(token, {});
      setEvents(all);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load events.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadAllEvents();
  }, [loadAllEvents]);

  const notify = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(null), 4000);
  };

  const openCreateModal = () => {
    setEditingId(null);
    setFormState(emptyForm);
    setFormOpen(true);
  };

  const openEditModal = (evt: EventItem) => {
    setEditingId(evt.id);
    setFormState({
      eventCode: evt.eventCode,
      name: evt.name,
      venue: evt.venue,
      category: evt.category,
      eventDateTime: toDateTimeLocalInput(evt.eventDateTime),
      ticketPrice: String(evt.ticketPrice),
      seatsAvailable: String(evt.seatsAvailable),
    });
    setFormOpen(true);
  };

  const handleSaveEvent = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setError(null);
    setSaving(true);

    const payload: EventPayload = {
      eventCode: formState.eventCode.trim(),
      name: formState.name.trim(),
      venue: formState.venue.trim(),
      category: formState.category.trim(),
      eventDateTime: new Date(formState.eventDateTime).toISOString(),
      ticketPrice: Number(formState.ticketPrice),
      seatsAvailable: Number(formState.seatsAvailable),
    };

    try {
      if (editingId) {
        const { event } = await apiClient.updateEvent(token, editingId, payload);
        setEvents((prev) => prev.map((item) => (item.id === editingId ? event : item)));
        notify(`Updated "${event.name}".`);
      } else {
        const { event } = await apiClient.createEvent(token, payload);
        setEvents((prev) => [...prev, event]);
        notify(`Created "${event.name}".`);
      }
      setFormOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save event.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (evt: EventItem) => {
    if (!token) return;
    setError(null);
    try {
      await apiClient.deleteEvent(token, evt.id);
      setEvents((prev) => prev.filter((item) => item.id !== evt.id));
      notify(`Deleted "${evt.name}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete event.');
    }
  };

  const handleAddSeatsSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || !seatTarget) return;
    setError(null);
    try {
      const seats = parseInt(seatsToAdd, 10);
      const { event } = await apiClient.addSeats(token, seatTarget.id, seats);
      setEvents((prev) => prev.map((item) => (item.id === seatTarget.id ? event : item)));
      notify(`Added ${seats} seats to "${event.name}".`);
      setSeatTarget(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add seats.');
    }
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white sm:text-3xl">Admin Event Console</h1>
          <p className="mt-1 text-sm text-slate-400">
            Create, edit, delete events, and manage seat inventory.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 transition hover:bg-indigo-500"
        >
          <Plus className="h-4 w-4" />
          Add New Event
        </button>
      </div>

      {successMsg && (
        <div className="mt-5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
          {successMsg}
        </div>
      )}

      {error && (
        <div className="mt-5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          {error}
        </div>
      )}

      <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/70">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-400">Loading events...</div>
        ) : events.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-400">
            No events found. Click &ldquo;Add New Event&rdquo; to publish one.
          </div>
        ) : (
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="border-b border-slate-800 bg-slate-950/60 text-xs uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-3.5">Code</th>
                <th className="px-4 py-3.5">Event</th>
                <th className="px-4 py-3.5">Category</th>
                <th className="px-4 py-3.5">Date & Time</th>
                <th className="px-4 py-3.5">Price</th>
                <th className="px-4 py-3.5">Seats</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {events.map((evt) => (
                <tr key={evt.id} className="hover:bg-slate-800/30">
                  <td className="px-4 py-3.5 font-mono text-xs text-indigo-300">{evt.eventCode}</td>
                  <td className="px-4 py-3.5">
                    <p className="font-semibold text-white">{evt.name}</p>
                    <p className="text-xs text-slate-400">{evt.venue}</p>
                  </td>
                  <td className="px-4 py-3.5 capitalize text-slate-300">{evt.category}</td>
                  <td className="px-4 py-3.5 text-slate-300">{formatDateTime(evt.eventDateTime)}</td>
                  <td className="px-4 py-3.5 font-medium text-white">
                    {formatCurrency(evt.ticketPrice)}
                  </td>
                  <td className="px-4 py-3.5 font-semibold text-emerald-300">
                    {evt.seatsAvailable}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSeatTarget(evt);
                          setSeatsToAdd('25');
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20"
                      >
                        <PlusCircle className="h-3.5 w-3.5" />
                        Seats
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(evt)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(evt)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Create / Edit Event Modal */}
      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">
                {editingId ? 'Edit Event' : 'Add New Event'}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEvent} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-400">Event Code</label>
                  <input
                    required
                    value={formState.eventCode}
                    onChange={(e) => setFormState((s) => ({ ...s, eventCode: e.target.value }))}
                    placeholder="CONC-2026-99"
                    className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400">Category</label>
                  <select
                    value={formState.category}
                    onChange={(e) => setFormState((s) => ({ ...s, category: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="concert">Concert</option>
                    <option value="conference">Conference</option>
                    <option value="sports">Sports</option>
                    <option value="theatre">Theatre</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400">Event Name</label>
                <input
                  required
                  value={formState.name}
                  onChange={(e) => setFormState((s) => ({ ...s, name: e.target.value }))}
                  placeholder="Indie Music Festival"
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400">Venue</label>
                <input
                  required
                  value={formState.venue}
                  onChange={(e) => setFormState((s) => ({ ...s, venue: e.target.value }))}
                  placeholder="City Amphitheatre"
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-slate-400">Date & Time</label>
                  <input
                    type="datetime-local"
                    required
                    value={formState.eventDateTime}
                    onChange={(e) => setFormState((s) => ({ ...s, eventDateTime: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400">Price (₹)</label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    required
                    value={formState.ticketPrice}
                    onChange={(e) => setFormState((s) => ({ ...s, ticketPrice: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400">Seats</label>
                  <input
                    type="number"
                    min={0}
                    step={1}
                    required
                    value={formState.seatsAvailable}
                    onChange={(e) => setFormState((s) => ({ ...s, seatsAvailable: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="rounded-xl border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Event'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Seats Modal */}
      {seatTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
            <h2 className="text-lg font-bold text-white">Add Seats</h2>
            <p className="mt-1 text-sm text-slate-400">
              {seatTarget.name} (currently {seatTarget.seatsAvailable} seats)
            </p>

            <form onSubmit={handleAddSeatsSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-400">Seats to add</label>
                <input
                  type="number"
                  min={1}
                  step={1}
                  required
                  value={seatsToAdd}
                  onChange={(e) => setSeatsToAdd(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSeatTarget(null)}
                  className="rounded-xl border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-500"
                >
                  Add Seats
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
