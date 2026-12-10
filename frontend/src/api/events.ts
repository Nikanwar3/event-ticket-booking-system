import apiClient from './client';
import type { Event } from '../types';

export interface SearchParams {
  name?: string;
  venue?: string;
  category?: string;
  dateFrom?: string;
  dateTo?: string;
  minPrice?: string;
  maxPrice?: string;
}

export interface EventInput {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export const listEvents = async (): Promise<Event[]> => {
  const res = await apiClient.get<{ events: Event[] }>('/events');
  return res.data.events;
};

export const searchEvents = async (params: SearchParams): Promise<Event[]> => {
  const query = new URLSearchParams(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== '') as [string, string][]
  ).toString();
  const res = await apiClient.get<{ events: Event[] }>(`/events/search${query ? `?${query}` : ''}`);
  return res.data.events;
};

export const createEvent = async (payload: EventInput): Promise<Event> => {
  const res = await apiClient.post<{ event: Event }>('/events', payload);
  return res.data.event;
};

export const updateEvent = async (id: string, payload: Partial<EventInput>): Promise<Event> => {
  const res = await apiClient.put<{ event: Event }>(`/events/${id}`, payload);
  return res.data.event;
};

export const deleteEvent = async (id: string): Promise<void> => {
  await apiClient.delete(`/events/${id}`);
};

export const addSeats = async (id: string, seats: number): Promise<Event> => {
  const res = await apiClient.post<{ event: Event }>(`/events/${id}/add-seats`, { seats });
  return res.data.event;
};

export const bookEvent = async (id: string, tickets: number) => {
  const res = await apiClient.post(`/events/${id}/book`, { tickets });
  return res.data.booking;
};
