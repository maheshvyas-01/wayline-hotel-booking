export interface Hotel {
  id: number; name: string; location: string; description: string; amenities: string[];
  pricePerNight: number; totalRooms: number;
  availableRooms: number | null; nights: number | null; totalForStay: number | null;
}
export interface Policy { freeUntil: string; partialUntil: string; refundPercentNow: number; }
export interface Quote {
  hotelId: number; hotelName: string; checkIn: string; checkOut: string; nights: number;
  pricePerNight: number; total: number; availableRooms: number; policy: Policy;
}
export interface StayOption { checkIn: string; checkOut: string; availableRooms: number; total: number; shiftDays: number; }
export interface Booking {
  reference: string; hotelId: number; hotelName: string; hotelLocation: string; guestName: string; email: string;
  checkIn: string; checkOut: string; nights: number; totalAmount: number; status: 'CONFIRMED' | 'CANCELLED';
  createdAt: string; cancelledAt: string | null; refundAmount: number | null;
  cancellable: boolean; policy: Policy | null; refundIfCancelledNow: number | null;
}
export interface BookingRequest { hotelId: number; guestName: string; email: string; checkIn: string; checkOut: string; }
export interface DateRange { checkIn: string | null; checkOut: string | null; }
