import { Component, OnInit, ChangeDetectionStrategy, ChangeDetectorRef, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';

import { environment } from '../../environments/environment';
import { Hotel } from '../shared/models/hotel.model';
import { Room } from '../shared/models/room.model';
import { Promotion } from '../shared/models/promotion.model';
import { ROOM_TYPES } from '../shared/config/constants';
import { UserBooking, BookingStatus } from '../booking/utils/booking.model';
import { NotificationService } from '../shared/services/notification.service';

type AdminTab = 'hotels' | 'rooms' | 'promotions' | 'bookings' | 'operations';
type OperationsSection = 'front-desk' | 'rooms' | 'revenue' | 'guests' | 'housekeeping' | 'audit';

type PhysicalRoomStatus = 'available' | 'occupied' | 'dirty' | 'clean' | 'maintenance';
type HousekeepingStatus = 'open' | 'in-progress' | 'done' | 'blocked';
type PaymentStatus = 'pending' | 'authorized' | 'paid' | 'partial' | 'refunded' | 'failed';

interface PhysicalRoom {
  _id?: string;
  hotelId: string;
  roomType: Room['type'];
  roomNumber: string;
  floor: number;
  status: PhysicalRoomStatus;
  currentBookingId?: string;
}

interface Payment {
  _id?: string;
  bookingId: string;
  amount: number;
  currency: string;
  method: 'cash' | 'card' | 'bank-transfer' | 'online' | 'pay-link';
  status: PaymentStatus;
  transactionRef?: string;
}

interface HotelPolicy {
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

interface GuestProfile {
  _id?: string;
  userId?: string;
  fullName: string;
  email: string;
  phone?: string;
  documentId?: string;
  country?: string;
  preferences?: string;
  notes?: string;
}

interface RatePlan {
  _id?: string;
  hotelId: string;
  name: string;
  roomType?: Room['type'];
  refundable: boolean;
  breakfastIncluded: boolean;
  weekdayMultiplier: number;
  weekendMultiplier: number;
  minNights: number;
  active: boolean;
}

interface HousekeepingTask {
  _id?: string;
  hotelId: string;
  physicalRoomId: string;
  title: string;
  status: HousekeepingStatus;
  priority: 'low' | 'normal' | 'high';
  assignedTo?: string;
}

interface OperationsMetrics {
  totalBookings: number;
  activeBookings: number;
  occupancyRate: number;
  revenue: number;
  paidRevenue: number;
  averageDailyRate: number;
  revPar: number;
  cancellations: number;
  dirtyOrMaintenanceRooms: number;
  openHousekeepingTasks: number;
}

interface AuditLog {
  _id?: string;
  action: string;
  entityType: string;
  entityId?: string;
  actorRole?: string;
  createdAt?: Date | string;
}

interface CalendarBooking extends UserBooking {
  assignedRoomIds?: string[];
  paymentStatus?: 'unpaid' | 'partial' | 'paid' | 'refunded';
  source?: string;
}

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-dashboard.html',
  styleUrl: './admin-dashboard.scss',
})
export class AdminDashboard implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly notifications = inject(NotificationService);
  private readonly apiUrl = environment.apiUrl;

  activeTab: AdminTab = 'hotels';
  activeOperationsSection: OperationsSection = 'front-desk';
  loading = false;
  errorMessage = '';
  successMessage = '';

  hotels: Hotel[] = [];
  rooms: Room[] = [];
  promotions: Promotion[] = [];
  bookings: UserBooking[] = [];
  calendarBookings: CalendarBooking[] = [];
  physicalRooms: PhysicalRoom[] = [];
  payments: Payment[] = [];
  guests: GuestProfile[] = [];
  ratePlans: RatePlan[] = [];
  housekeepingTasks: HousekeepingTask[] = [];
  auditLogs: AuditLog[] = [];
  metrics: OperationsMetrics | null = null;
  selectedOperationsHotelId = '';
  bookingStatusFilter: 'all' | BookingStatus = 'all';

  readonly bookingStatuses: BookingStatus[] = [
    'pending',
    'confirmed',
    'checked-in',
    'completed',
    'cancelled',
    'no-show',
  ];

  readonly roomTypes = Object.entries(ROOM_TYPES).map(([value, label]) => ({
    value,
    label,
  }));

  readonly roomStatuses: PhysicalRoomStatus[] = ['available', 'clean', 'dirty', 'occupied', 'maintenance'];
  readonly housekeepingStatuses: HousekeepingStatus[] = ['open', 'in-progress', 'done', 'blocked'];
  readonly paymentStatuses: PaymentStatus[] = ['pending', 'authorized', 'paid', 'partial', 'refunded', 'failed'];
  readonly operationsSections: { value: OperationsSection; label: string; detail: string }[] = [
    { value: 'front-desk', label: 'Front desk', detail: 'Calendar, assignments, check-in/out' },
    { value: 'rooms', label: 'Rooms', detail: 'Physical rooms and hotel policies' },
    { value: 'revenue', label: 'Revenue', detail: 'Rate plans and payments' },
    { value: 'guests', label: 'Guest CRM', detail: 'Profiles, preferences, notes' },
    { value: 'housekeeping', label: 'Housekeeping', detail: 'Tasks and room readiness' },
    { value: 'audit', label: 'Audit', detail: 'Recent administrative activity' },
  ];

  hotelForm = {
    _id: '',
    name: '',
    location: '',
    description: '',
    rating: 4,
    imageUrl: '',
  };

  roomForm = {
    _id: '',
    hotelId: '',
    type: 'single-1' as Room['type'],
    basePrice: 100,
    amenities: 'wifi,bathroom,ac',
    capacity: 1,
    totalRooms: 1,
  };

  promotionForm = {
    _id: '',
    name: '',
    description: '',
    type: 'family-discount' as Promotion['type'],
    minAdults: 1,
    freeChildrenUnderAge: 0,
    startDate: this.toDateInput(new Date()),
    endDate: this.toDateInput(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)),
    discountPercentage: 10,
  };

  physicalRoomForm = {
    _id: '',
    hotelId: '',
    roomType: 'single-1' as Room['type'],
    roomNumber: '',
    floor: 1,
    status: 'available' as PhysicalRoomStatus,
  };

  policyForm: HotelPolicy = {
    hotelId: '',
    checkInTime: '15:00',
    checkOutTime: '11:00',
    cancellationHours: 48,
    cancellationFeePercentage: 50,
    childrenPolicy: '',
    petPolicy: '',
    taxPercentage: 13,
    extraGuestFee: 0,
  };

  ratePlanForm = {
    _id: '',
    hotelId: '',
    name: '',
    roomType: '' as '' | Room['type'],
    refundable: true,
    breakfastIncluded: false,
    weekdayMultiplier: 1,
    weekendMultiplier: 1.15,
    minNights: 1,
    active: true,
  };

  guestForm = {
    _id: '',
    fullName: '',
    email: '',
    phone: '',
    documentId: '',
    country: '',
    preferences: '',
    notes: '',
  };

  housekeepingForm = {
    hotelId: '',
    physicalRoomId: '',
    title: 'Clean room',
    status: 'open' as HousekeepingStatus,
    priority: 'normal' as 'low' | 'normal' | 'high',
    assignedTo: '',
  };

  ngOnInit(): void {
    this.loadAll();
  }

  setTab(tab: AdminTab): void {
    this.activeTab = tab;
    this.clearMessages();
  }

  setOperationsSection(section: OperationsSection): void {
    this.activeOperationsSection = section;
  }

  loadAll(): void {
    this.loading = true;
    this.clearMessages();

    this.http.get<Hotel[]>(`${this.apiUrl}/hotels`).subscribe({
      next: (hotels) => {
        this.hotels = hotels;
        this.loadRooms();
      },
      error: (error) => this.handleError(error, 'Unable to load hotels.'),
    });
  }

  loadRooms(): void {
    this.http.get<Room[]>(`${this.apiUrl}/rooms`).subscribe({
      next: (rooms) => {
        this.rooms = rooms;
        this.loadPromotions();
      },
      error: (error) => this.handleError(error, 'Unable to load rooms.'),
    });
  }

  loadPromotions(): void {
    this.http.get<Promotion[]>(`${this.apiUrl}/promotions`).subscribe({
      next: (promotions) => {
        this.promotions = promotions;
        this.loadBookings();
      },
      error: (error) => this.handleError(error, 'Unable to load promotions.'),
    });
  }

  loadBookings(): void {
    this.http.get<UserBooking[]>(`${this.apiUrl}/bookings`).subscribe({
      next: (bookings) => {
        this.bookings = bookings;
        this.prepareOperationsDefaults();
        this.loadOperations();
        this.loading = false;
        this.cdr.markForCheck();
      },
      error: (error) => this.handleError(error, 'Unable to load bookings.'),
    });
  }

  saveHotel(): void {
    const payload = {
      name: this.hotelForm.name.trim(),
      location: this.hotelForm.location.trim(),
      description: this.hotelForm.description.trim(),
      rating: Number(this.hotelForm.rating),
      imageUrl: this.hotelForm.imageUrl.trim() || undefined,
    };

    const request = this.hotelForm._id
      ? this.http.put<Hotel>(`${this.apiUrl}/hotels/${this.hotelForm._id}`, payload)
      : this.http.post<Hotel>(`${this.apiUrl}/hotels`, payload);

    this.persist(request, 'Hotel saved.', () => this.resetHotelForm());
  }

  editHotel(hotel: Hotel): void {
    this.hotelForm = {
      _id: hotel._id || '',
      name: hotel.name,
      location: hotel.location,
      description: hotel.description || '',
      rating: hotel.rating || 4,
      imageUrl: hotel.imageUrl || '',
    };
    this.activeTab = 'hotels';
  }

  deleteHotel(hotel: Hotel): void {
    if (!hotel._id) return;
    this.persist(this.http.delete<void>(`${this.apiUrl}/hotels/${hotel._id}`), 'Hotel deleted.');
  }

  saveRoom(): void {
    const payload = {
      hotelId: this.roomForm.hotelId,
      type: this.roomForm.type,
      basePrice: Number(this.roomForm.basePrice),
      amenities: this.roomForm.amenities
        .split(',')
        .map((amenity) => amenity.trim())
        .filter(Boolean),
      capacity: Number(this.roomForm.capacity),
      totalRooms: Number(this.roomForm.totalRooms),
    };

    const request = this.roomForm._id
      ? this.http.put<Room>(`${this.apiUrl}/rooms/${this.roomForm._id}`, payload)
      : this.http.post<Room>(`${this.apiUrl}/rooms`, payload);

    this.persist(request, 'Room saved.', () => this.resetRoomForm());
  }

  editRoom(room: Room): void {
    this.roomForm = {
      _id: room._id || '',
      hotelId: room.hotelId,
      type: room.type,
      basePrice: room.basePrice,
      amenities: room.amenities.join(','),
      capacity: room.capacity,
      totalRooms: room.totalRooms,
    };
    this.activeTab = 'rooms';
  }

  deleteRoom(room: Room): void {
    if (!room._id) return;
    this.persist(this.http.delete<void>(`${this.apiUrl}/rooms/${room._id}`), 'Room deleted.');
  }

  savePromotion(): void {
    const payload = {
      name: this.promotionForm.name.trim(),
      description: this.promotionForm.description.trim(),
      type: this.promotionForm.type,
      rules: {
        minAdults: Number(this.promotionForm.minAdults),
        freeChildrenUnderAge: Number(this.promotionForm.freeChildrenUnderAge),
      },
      startDate: this.promotionForm.startDate,
      endDate: this.promotionForm.endDate,
      discountPercentage: Number(this.promotionForm.discountPercentage),
    };

    const request = this.promotionForm._id
      ? this.http.put<Promotion>(`${this.apiUrl}/promotions/${this.promotionForm._id}`, payload)
      : this.http.post<Promotion>(`${this.apiUrl}/promotions`, payload);

    this.persist(request, 'Promotion saved.', () => this.resetPromotionForm());
  }

  editPromotion(promotion: Promotion): void {
    this.promotionForm = {
      _id: promotion._id || '',
      name: promotion.name,
      description: promotion.description,
      type: promotion.type,
      minAdults: promotion.rules?.minAdults || 0,
      freeChildrenUnderAge: promotion.rules?.freeChildrenUnderAge || 0,
      startDate: this.toDateInput(promotion.startDate),
      endDate: this.toDateInput(promotion.endDate),
      discountPercentage: promotion.discountPercentage,
    };
    this.activeTab = 'promotions';
  }

  deletePromotion(promotion: Promotion): void {
    if (!promotion._id) return;
    this.persist(
      this.http.delete<void>(`${this.apiUrl}/promotions/${promotion._id}`),
      'Promotion deleted.'
    );
  }

  updateBookingStatus(booking: UserBooking, status: BookingStatus): void {
    this.persist(
      this.http.put<UserBooking>(`${this.apiUrl}/bookings/${booking.id}`, { status }),
      `Booking marked as ${status}.`
    );
  }

  cancelBookingAsAdmin(booking: UserBooking): void {
    this.persist(
      this.http.patch(`${this.apiUrl}/bookings/${booking.id}/cancel`, {}),
      'Booking cancelled.'
    );
  }

  loadOperations(): void {
    this.http.get<OperationsMetrics>(`${this.apiUrl}/operations/metrics`).subscribe({
      next: (metrics) => {
        this.metrics = metrics;
        this.cdr.markForCheck();
      },
      error: (error) => this.handleError(error, 'Unable to load operational metrics.'),
    });

    this.http.get<CalendarBooking[]>(`${this.apiUrl}/operations/calendar`).subscribe({
      next: (bookings) => {
        this.calendarBookings = bookings;
        this.cdr.markForCheck();
      },
      error: (error) => this.handleError(error, 'Unable to load operations calendar.'),
    });

    this.http.get<PhysicalRoom[]>(`${this.apiUrl}/operations/physical-rooms`).subscribe({
      next: (rooms) => {
        this.physicalRooms = rooms;
        this.cdr.markForCheck();
      },
      error: (error) => this.handleError(error, 'Unable to load physical rooms.'),
    });

    this.http.get<Payment[]>(`${this.apiUrl}/operations/payments`).subscribe({
      next: (payments) => {
        this.payments = payments;
        this.cdr.markForCheck();
      },
      error: (error) => this.handleError(error, 'Unable to load payments.'),
    });

    this.http.get<GuestProfile[]>(`${this.apiUrl}/operations/guests`).subscribe({
      next: (guests) => {
        this.guests = guests;
        this.cdr.markForCheck();
      },
      error: (error) => this.handleError(error, 'Unable to load guest profiles.'),
    });

    this.http.get<RatePlan[]>(`${this.apiUrl}/operations/rate-plans`).subscribe({
      next: (ratePlans) => {
        this.ratePlans = ratePlans;
        this.cdr.markForCheck();
      },
      error: (error) => this.handleError(error, 'Unable to load rate plans.'),
    });

    this.http.get<HousekeepingTask[]>(`${this.apiUrl}/operations/housekeeping`).subscribe({
      next: (tasks) => {
        this.housekeepingTasks = tasks;
        this.cdr.markForCheck();
      },
      error: (error) => this.handleError(error, 'Unable to load housekeeping tasks.'),
    });

    this.http.get<AuditLog[]>(`${this.apiUrl}/operations/audit-logs`).subscribe({
      next: (auditLogs) => {
        this.auditLogs = auditLogs;
        this.cdr.markForCheck();
      },
      error: (error) => this.handleError(error, 'Unable to load audit logs.'),
    });

    if (this.selectedOperationsHotelId) {
      this.loadPolicy(this.selectedOperationsHotelId);
    }
  }

  savePhysicalRoom(): void {
    const payload = {
      hotelId: this.physicalRoomForm.hotelId,
      roomType: this.physicalRoomForm.roomType,
      roomNumber: this.physicalRoomForm.roomNumber.trim(),
      floor: Number(this.physicalRoomForm.floor),
      status: this.physicalRoomForm.status,
    };
    const request = this.physicalRoomForm._id
      ? this.http.put<PhysicalRoom>(`${this.apiUrl}/operations/physical-rooms/${this.physicalRoomForm._id}`, payload)
      : this.http.post<PhysicalRoom>(`${this.apiUrl}/operations/physical-rooms`, payload);
    this.persist(request, 'Physical room saved.', () => this.resetPhysicalRoomForm());
  }

  editPhysicalRoom(room: PhysicalRoom): void {
    this.physicalRoomForm = {
      _id: room._id || '',
      hotelId: room.hotelId,
      roomType: room.roomType,
      roomNumber: room.roomNumber,
      floor: room.floor,
      status: room.status,
    };
    this.activeTab = 'operations';
  }

  savePolicy(): void {
    if (!this.policyForm.hotelId) return;
    this.persist(
      this.http.put<HotelPolicy>(`${this.apiUrl}/operations/policies/${this.policyForm.hotelId}`, this.policyForm),
      'Hotel policy saved.'
    );
  }

  saveRatePlan(): void {
    const payload = {
      ...this.ratePlanForm,
      hotelId: this.ratePlanForm.hotelId,
      roomType: this.ratePlanForm.roomType || undefined,
      weekdayMultiplier: Number(this.ratePlanForm.weekdayMultiplier),
      weekendMultiplier: Number(this.ratePlanForm.weekendMultiplier),
      minNights: Number(this.ratePlanForm.minNights),
    };
    const request = this.ratePlanForm._id
      ? this.http.put<RatePlan>(`${this.apiUrl}/operations/rate-plans/${this.ratePlanForm._id}`, payload)
      : this.http.post<RatePlan>(`${this.apiUrl}/operations/rate-plans`, payload);
    this.persist(request, 'Rate plan saved.', () => this.resetRatePlanForm());
  }

  editRatePlan(ratePlan: RatePlan): void {
    this.ratePlanForm = {
      _id: ratePlan._id || '',
      hotelId: ratePlan.hotelId,
      name: ratePlan.name,
      roomType: ratePlan.roomType || '',
      refundable: ratePlan.refundable,
      breakfastIncluded: ratePlan.breakfastIncluded,
      weekdayMultiplier: ratePlan.weekdayMultiplier,
      weekendMultiplier: ratePlan.weekendMultiplier,
      minNights: ratePlan.minNights,
      active: ratePlan.active,
    };
    this.activeTab = 'operations';
  }

  saveGuestProfile(): void {
    const payload = { ...this.guestForm };
    const request = this.guestForm._id
      ? this.http.put<GuestProfile>(`${this.apiUrl}/operations/guests/${this.guestForm._id}`, payload)
      : this.http.post<GuestProfile>(`${this.apiUrl}/operations/guests`, payload);
    this.persist(request, 'Guest profile saved.', () => this.resetGuestForm());
  }

  editGuestProfile(guest: GuestProfile): void {
    this.guestForm = {
      _id: guest._id || '',
      fullName: guest.fullName,
      email: guest.email,
      phone: guest.phone || '',
      documentId: guest.documentId || '',
      country: guest.country || '',
      preferences: guest.preferences || '',
      notes: guest.notes || '',
    };
    this.activeTab = 'operations';
  }

  saveHousekeepingTask(): void {
    const request = this.http.post<HousekeepingTask>(`${this.apiUrl}/operations/housekeeping`, {
      ...this.housekeepingForm,
      assignedTo: this.housekeepingForm.assignedTo || undefined,
    });
    this.persist(request, 'Housekeeping task created.', () => this.resetHousekeepingForm());
  }

  updateHousekeepingStatus(task: HousekeepingTask, status: HousekeepingStatus): void {
    this.persist(
      this.http.put<HousekeepingTask>(`${this.apiUrl}/operations/housekeeping/${task._id}`, { status }),
      `Housekeeping task marked as ${status}.`
    );
  }

  assignFirstAvailableRoom(booking: UserBooking): void {
    const roomType = booking.roomSelections?.[0]?.roomType || booking.roomType;
    const room = this.physicalRooms.find(
      (physicalRoom) =>
        physicalRoom.hotelId === booking.hotelId &&
        physicalRoom.roomType === roomType &&
        ['available', 'clean'].includes(physicalRoom.status) &&
        !physicalRoom.currentBookingId
    );
    if (!room?._id) {
      this.notifications.warning('No matching physical room is available.');
      return;
    }
    this.persist(
      this.http.post<UserBooking>(`${this.apiUrl}/operations/bookings/${booking.id}/assign-rooms`, {
        roomIds: [room._id],
      }),
      `Room ${room.roomNumber} assigned.`
    );
  }

  checkInBooking(booking: UserBooking): void {
    this.persist(
      this.http.post<UserBooking>(`${this.apiUrl}/operations/bookings/${booking.id}/check-in`, {}),
      'Guest checked in.'
    );
  }

  checkOutBooking(booking: UserBooking): void {
    this.persist(
      this.http.post<UserBooking>(`${this.apiUrl}/operations/bookings/${booking.id}/check-out`, {}),
      'Guest checked out and housekeeping was queued.'
    );
  }

  createPaymentForBooking(booking: UserBooking): void {
    this.persist(
      this.http.post<Payment>(`${this.apiUrl}/operations/payments`, {
        bookingId: booking.id,
        amount: booking.totalPrice,
        currency: 'USD',
        method: 'card',
        status: 'paid',
        transactionRef: `manual-${Date.now()}`,
      }),
      'Payment recorded.'
    );
  }

  sendBookingNotification(booking: UserBooking): void {
    this.persist(
      this.http.post(`${this.apiUrl}/operations/bookings/${booking.id}/notify`, {
        channel: 'email',
        type: 'confirmation',
      }),
      'Confirmation notification queued.'
    );
  }

  getHotelName(hotelId: string): string {
    return this.hotels.find((hotel) => hotel._id === hotelId)?.name || 'Unknown hotel';
  }

  get visibleBookings(): UserBooking[] {
    if (this.bookingStatusFilter === 'all') {
      return this.bookings;
    }
    return this.bookings.filter((booking) => booking.status === this.bookingStatusFilter);
  }

  get frontDeskBookings(): CalendarBooking[] {
    return this.calendarBookings.filter((booking) =>
      ['pending', 'confirmed', 'checked-in'].includes(booking.status)
    );
  }

  get unpaidBookings(): CalendarBooking[] {
    return this.calendarBookings.filter((booking) => booking.paymentStatus !== 'paid');
  }

  get roomsNeedingAttention(): PhysicalRoom[] {
    return this.physicalRooms.filter((room) => ['dirty', 'maintenance', 'occupied'].includes(room.status));
  }

  getBookingRooms(booking: UserBooking): string {
    if (booking.roomSelections?.length) {
      return booking.roomSelections
        .map((selection) => `${selection.quantity}x ${selection.roomType}`)
        .join(', ');
    }
    return booking.roomType && booking.quantity ? `${booking.quantity}x ${booking.roomType}` : 'Room';
  }

  formatDate(date: Date | string): string {
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }

  resetHotelForm(): void {
    this.hotelForm = { _id: '', name: '', location: '', description: '', rating: 4, imageUrl: '' };
  }

  resetRoomForm(): void {
    this.roomForm = {
      _id: '',
      hotelId: this.hotels[0]?._id || '',
      type: 'single-1',
      basePrice: 100,
      amenities: 'wifi,bathroom,ac',
      capacity: 1,
      totalRooms: 1,
    };
  }

  resetPromotionForm(): void {
    this.promotionForm = {
      _id: '',
      name: '',
      description: '',
      type: 'family-discount',
      minAdults: 1,
      freeChildrenUnderAge: 0,
      startDate: this.toDateInput(new Date()),
      endDate: this.toDateInput(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)),
      discountPercentage: 10,
    };
  }

  resetPhysicalRoomForm(): void {
    this.physicalRoomForm = {
      _id: '',
      hotelId: this.selectedOperationsHotelId || this.hotels[0]?._id || '',
      roomType: 'single-1',
      roomNumber: '',
      floor: 1,
      status: 'available',
    };
  }

  resetRatePlanForm(): void {
    this.ratePlanForm = {
      _id: '',
      hotelId: this.selectedOperationsHotelId || this.hotels[0]?._id || '',
      name: '',
      roomType: '',
      refundable: true,
      breakfastIncluded: false,
      weekdayMultiplier: 1,
      weekendMultiplier: 1.15,
      minNights: 1,
      active: true,
    };
  }

  resetGuestForm(): void {
    this.guestForm = {
      _id: '',
      fullName: '',
      email: '',
      phone: '',
      documentId: '',
      country: '',
      preferences: '',
      notes: '',
    };
  }

  resetHousekeepingForm(): void {
    this.housekeepingForm = {
      hotelId: this.selectedOperationsHotelId || this.hotels[0]?._id || '',
      physicalRoomId: this.physicalRooms[0]?._id || '',
      title: 'Clean room',
      status: 'open',
      priority: 'normal',
      assignedTo: '',
    };
  }

  loadPolicy(hotelId: string): void {
    if (!hotelId) return;
    this.http.get<HotelPolicy>(`${this.apiUrl}/operations/policies/${hotelId}`).subscribe({
      next: (policy) => {
        this.policyForm = policy;
        this.selectedOperationsHotelId = hotelId;
        this.cdr.markForCheck();
      },
      error: (error) => this.handleError(error, 'Unable to load hotel policy.'),
    });
  }

  getPhysicalRoomLabel(id?: string): string {
    const room = this.physicalRooms.find((physicalRoom) => physicalRoom._id === id);
    return room ? `${room.roomNumber} · ${room.roomType}` : 'Room';
  }

  getBookingPaymentStatus(booking: UserBooking): string {
    const operationalBooking = this.calendarBookings.find((item) => item.id === booking.id);
    return operationalBooking?.paymentStatus || 'unpaid';
  }

  getAssignedRoomNumbers(booking: UserBooking): string {
    const operationalBooking = this.calendarBookings.find((item) => item.id === booking.id);
    const roomIds = operationalBooking?.assignedRoomIds || [];
    if (!roomIds.length) return 'Unassigned';
    return roomIds.map((roomId) => this.getPhysicalRoomLabel(roomId).split(' · ')[0]).join(', ');
  }

  private prepareOperationsDefaults(): void {
    const firstHotelId = this.hotels[0]?._id || '';
    if (!this.selectedOperationsHotelId) {
      this.selectedOperationsHotelId = firstHotelId;
    }
    if (!this.physicalRoomForm.hotelId) this.physicalRoomForm.hotelId = this.selectedOperationsHotelId;
    if (!this.ratePlanForm.hotelId) this.ratePlanForm.hotelId = this.selectedOperationsHotelId;
    if (!this.housekeepingForm.hotelId) this.housekeepingForm.hotelId = this.selectedOperationsHotelId;
    if (!this.policyForm.hotelId) this.policyForm.hotelId = this.selectedOperationsHotelId;
  }

  private persist<T>(request: { subscribe: Function }, message: string, afterSave?: () => void): void {
    this.loading = true;
    this.clearMessages();

    request.subscribe({
      next: () => {
        this.successMessage = message;
        this.notifications.success(message);
        afterSave?.();
        this.loadAll();
      },
      error: (error: any) => this.handleError(error, message),
    });
  }

  private handleError(error: any, fallback: string): void {
    this.loading = false;
    this.errorMessage = error.error?.error || error.error?.message || fallback;
    this.notifications.error(this.errorMessage);
    this.cdr.markForCheck();
  }

  private clearMessages(): void {
    this.errorMessage = '';
    this.successMessage = '';
  }

  private toDateInput(date: Date | string): string {
    return new Date(date).toISOString().slice(0, 10);
  }
}
