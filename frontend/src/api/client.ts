import type { BookingItem, EventItem, EventSearchFilters, User } from '../types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

interface ApiErrorShape {
  error?: {
    code?: string;
    message?: string;
  };
  message?: string;
}

export class ApiClientError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = 'ApiClientError';
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null,
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  const data = (await response.json().catch(() => ({}))) as ApiErrorShape & T;

  if (!response.ok) {
    const message = data.error?.message || data.message || 'Request failed. Please try again.';
    throw new ApiClientError(message, response.status);
  }

  return data;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface EventPayload {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  eventDateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export const apiClient = {
  register(payload: { name: string; email: string; password: string }): Promise<AuthResponse> {
    return request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  login(payload: { email: string; password: string }): Promise<AuthResponse> {
    return request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getUpcomingEvents(token: string): Promise<{ events: EventItem[] }> {
    return request<{ events: EventItem[] }>('/events', { method: 'GET' }, token);
  },

  searchEvents(token: string, filters: EventSearchFilters): Promise<{ events: EventItem[] }> {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && String(value).trim() !== '') {
        params.set(key, String(value).trim());
      }
    });
    const qs = params.toString();
    return request<{ events: EventItem[] }>(
      `/events/search${qs ? `?${qs}` : ''}`,
      { method: 'GET' },
      token,
    );
  },

  createEvent(token: string, payload: EventPayload): Promise<{ event: EventItem }> {
    return request<{ event: EventItem }>(
      '/events',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      token,
    );
  },

  updateEvent(
    token: string,
    id: string,
    payload: Partial<EventPayload>,
  ): Promise<{ event: EventItem }> {
    return request<{ event: EventItem }>(
      `/events/${id}`,
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      },
      token,
    );
  },

  deleteEvent(token: string, id: string): Promise<{ message: string }> {
    return request<{ message: string }>(`/events/${id}`, { method: 'DELETE' }, token);
  },

  addSeats(token: string, id: string, seats: number): Promise<{ event: EventItem }> {
    return request<{ event: EventItem }>(
      `/events/${id}/add-seats`,
      {
        method: 'POST',
        body: JSON.stringify({ seats }),
      },
      token,
    );
  },

  bookTickets(token: string, eventId: string, tickets: number): Promise<{ booking: BookingItem }> {
    return request<{ booking: BookingItem }>(
      `/events/${eventId}/book`,
      {
        method: 'POST',
        body: JSON.stringify({ tickets }),
      },
      token,
    );
  },

  getMyBookings(token: string): Promise<{ bookings: BookingItem[] }> {
    return request<{ bookings: BookingItem[] }>('/bookings/me', { method: 'GET' }, token);
  },

  cancelBooking(token: string, bookingId: string): Promise<{ booking: BookingItem }> {
    return request<{ booking: BookingItem }>(
      `/bookings/${bookingId}/cancel`,
      { method: 'POST' },
      token,
    );
  },
};
