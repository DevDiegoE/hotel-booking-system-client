export interface CreateBookingRequest {
  userId: string;
  hotelId: string;
  roomSelections: {
    roomType: 'single-1' | 'single-2' | 'single-3' | 'suite-2' | 'suite-family';
    quantity: number;
  }[];
  checkInDate: Date;
  checkOutDate: Date;
  totalPrice: number;
  guests: {
    type: 'adult' | 'child';
    count: number;
  };
  appliedPromotions?: string[];
}

export interface CreateBookingResponse {
  bookings: {
    id: string;
    userId: string;
    hotelId: string;
    roomId: string;
    roomType: 'single-1' | 'single-2' | 'single-3' | 'suite-2' | 'suite-family';
    quantity: number;
    checkInDate: Date;
    checkOutDate: Date;
    totalPrice: number;
    guests: {
      type: 'adult' | 'child';
      count: number;
    };
    status: 'pending' | 'confirmed' | 'cancelled';
    createdAt: Date;
    updatedAt: Date;
  }[];
  totalRooms: number;
  totalPrice: number;
}

export interface UserBooking {
  id: string;
  userId: string;
  hotelId: string;
  hotelName: string;
  roomSelections?: {
    roomType: 'single-1' | 'single-2' | 'single-3' | 'suite-2' | 'suite-family';
    quantity: number;
  }[];
  roomType?: string;
  quantity?: number;
  checkInDate: Date;
  checkOutDate: Date;
  totalPrice: number;
  guests: {
    type: 'adult' | 'child';
    count: number;
  };
  status: 'pending' | 'confirmed' | 'cancelled';
  createdAt: Date;
  updatedAt: Date;
  canCancel: boolean;
}

export interface CancellationResponse {
  success: boolean;
  message: string;
  refundAmount?: number;
  cancellationFee?: number;
}

export interface BookingConfirmationData {
  hotelName: string;
  roomSelections: {
    roomType: 'single-1' | 'single-2' | 'single-3' | 'suite-2' | 'suite-family';
    quantity: number;
  }[];
  checkInDate: Date;
  checkOutDate: Date;
  guests: {
    type: 'adult' | 'child';
    count: number;
  };
  totalPrice: number;
  userName: string;
  email?: string;
  phone?: string;
  appliedPromotions?: string[];
}
