import apiClient from './client';
import type { Booking } from '../types';

export const myBookings = async (): Promise<Booking[]> => {
  const res = await apiClient.get<{ bookings: Booking[] }>('/bookings/me');
  return res.data.bookings;
};

export const cancelBooking = async (id: string): Promise<Booking> => {
  const res = await apiClient.post<{ booking: Booking }>(`/bookings/${id}/cancel`);
  return res.data.booking;
};
