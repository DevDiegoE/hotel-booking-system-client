export interface CreateBookingRequest {
  userId?: string;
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
  ratePlanId?: string;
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
    status: BookingStatus;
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
  status: BookingStatus;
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
  subtotal: number;
  taxAmount: number;
  totalPrice: number;
  userName: string;
  email?: string;
  phone?: string;
  appliedPromotions?: string[];
  policy?: HotelPolicy;
  ratePlan?: RatePlan;
}

export interface HotelPolicy {
  _id?: string;
  hotelId: string;
  checkInTime: string;
  checkOutTime: string;
  cancellationHours: number;
  cancellationFeePercentage: number;
  childrenPolicy: string;
  petPolicy: string;
  taxPercentage: number;
  extraGuestFee: number;
}

export interface RatePlan {
  _id?: string;
  hotelId: string;
  name: string;
  roomType?: 'single-1' | 'single-2' | 'single-3' | 'suite-2' | 'suite-family';
  refundable: boolean;
  breakfastIncluded: boolean;
  weekdayMultiplier: number;
  weekendMultiplier: number;
  minNights: number;
  active: boolean;
}

export interface GuestCheckoutInfo {
  fullName: string;
  email: string;
  phone: string;
  documentId?: string;
  country?: string;
  preferences?: string;
  paymentMethod: 'card' | 'cash';
  cardName?: string;
  cardLast4?: string;
}

export interface GuestProfile {
  _id: string;
  userId?: string;
  fullName: string;
  email: string;
  phone?: string;
  documentId?: string;
  country?: string;
  preferences?: string;
}

export interface Payment {
  _id: string;
  bookingId: string;
  amount: number;
  currency: string;
  method: 'cash' | 'card' | 'bank-transfer' | 'online' | 'pay-link';
  status: 'pending' | 'authorized' | 'paid' | 'partial' | 'refunded' | 'failed';
  provider?: 'mock' | 'stripe';
  providerPaymentIntentId?: string;
  clientSecret?: string;
  transactionRef?: string;
  cardLast4?: string;
  failureReason?: string;
  paidAt?: Date;
}

export interface PaymentIntentResponse {
  payment: Payment;
  provider: 'mock' | 'stripe';
  providerPaymentIntentId?: string;
  clientSecret: string | null;
  requiresAction: boolean;
}

export interface CheckoutSessionResponse {
  payment: Payment;
  provider: 'mock' | 'stripe';
  checkoutSessionId: string;
  url: string;
}

export interface PaymentConfirmationResponse {
  payment: Payment;
  bookingStatus: BookingStatus;
  paymentStatus: 'unpaid' | 'partial' | 'paid';
}

export type BookingStatus =
  | 'pending'
  | 'confirmed'
  | 'cancelled'
  | 'checked-in'
  | 'completed'
  | 'no-show';
