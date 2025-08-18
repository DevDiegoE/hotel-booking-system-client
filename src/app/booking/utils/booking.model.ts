export interface Room {
  id: string;
  name: string;
  description: string;
  pricePerNight: number;
  quantity: number;
}

export interface Promotion {
  id: string;
  title: string;
  description: string;
}

export interface BookingData {
  hotelId: string;
  hotelName: string;
  location: string;
  rating: number;
  arrivalDate: string;
  departureDate: string;
  rooms: Room[];
  totalPrice: number;
}

export interface BookingResponse {
  success: boolean;
  message: string;
  bookingId?: string;
}
