import { CalendarClock, MapPin, Tag, Users } from 'lucide-react';
import type { EventItem } from '../types';
import { formatCurrency, formatDateTime } from '../utils/formatters';

interface EventCardProps {
  event: EventItem;
  onBookClick: (event: EventItem) => void;
}

const categoryBadgeStyles: Record<string, string> = {
  concert: 'bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-500/30',
  conference: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  sports: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  theatre: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
};

export function EventCard({ event, onBookClick }: EventCardProps) {
  const hasStarted = new Date(event.eventDateTime) <= new Date();
  const isSoldOut = event.seatsAvailable <= 0;
  const isDisabled = hasStarted || isSoldOut;

  const badgeStyle =
    categoryBadgeStyles[event.category.toLowerCase()] ??
    'bg-indigo-500/15 text-indigo-300 border-indigo-500/30';

  const buttonLabel = hasStarted ? 'Event Started' : isSoldOut ? 'Sold Out' : 'Book Tickets';

  return (
    <article className="group flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/70 p-5 shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-500/40 hover:shadow-indigo-500/10">
      <div>
        <div className="flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${badgeStyle}`}
          >
            <Tag className="h-3 w-3" />
            {event.category}
          </span>
          <span className="rounded-md bg-slate-800 px-2 py-0.5 font-mono text-xs text-slate-400">
            {event.eventCode}
          </span>
        </div>

        <h3 className="mt-3 text-lg font-bold tracking-tight text-white group-hover:text-indigo-200">
          {event.name}
        </h3>

        <div className="mt-3 space-y-2 text-sm text-slate-300">
          <p className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-indigo-400" />
            <span className="truncate">{event.venue}</span>
          </p>
          <p className="flex items-center gap-2">
            <CalendarClock className="h-4 w-4 shrink-0 text-indigo-400" />
            <span>{formatDateTime(event.eventDateTime)}</span>
          </p>
          <p className="flex items-center gap-2">
            <Users className="h-4 w-4 shrink-0 text-indigo-400" />
            <span
              className={
                isSoldOut
                  ? 'font-semibold text-rose-400'
                  : event.seatsAvailable <= 10
                    ? 'font-medium text-amber-300'
                    : 'text-emerald-300'
              }
            >
              {isSoldOut ? '0 seats left' : `${event.seatsAvailable} seats available`}
            </span>
          </p>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-slate-800/90 pt-4">
        <div>
          <p className="text-[11px] uppercase tracking-wider text-slate-400">Ticket Price</p>
          <p className="text-xl font-bold text-white">{formatCurrency(event.ticketPrice)}</p>
        </div>

        <button
          type="button"
          disabled={isDisabled}
          onClick={() => onBookClick(event)}
          className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
            isDisabled
              ? 'cursor-not-allowed border border-slate-700 bg-slate-800/80 text-slate-500'
              : 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20 hover:bg-indigo-500 active:scale-[0.98]'
          }`}
        >
          {buttonLabel}
        </button>
      </div>
    </article>
  );
}
