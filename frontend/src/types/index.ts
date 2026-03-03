// src/types/index.ts
export interface Room {
  id: string;
  roomNumber: string;
  roomName: string;
  roomType: string;
  description: string;
  imageUrl?: string;
  pricePerNight: number;
  capacity: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface RoomRequest {
  roomName: string;
  roomType: string;
  description: string;
  imageUrl?: string;
  pricePerNight: number;
  capacity: number;
}

export interface Booking {
  id: string;
  customerId: string;
  roomId: string;
  checkInDate: string;   // ISO date string "2026-03-01"
  checkOutDate: string;
  totalPrice: number;
  status: 'PENDING' | 'CHECKED_IN' | 'CHECKED_OUT' | 'CANCELLED';
  createdAt?: string;
  updatedAt?: string;
}

export interface BookingRequest {
  customerId: string;
  roomId: string;
  checkInDate: string;
  checkOutDate: string;
}