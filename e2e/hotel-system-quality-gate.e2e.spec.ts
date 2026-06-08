import { expect, test, type APIRequestContext, type Page } from '@playwright/test';

const apiUrl = process.env.E2E_API_URL || 'http://localhost:3333/api/v1';

const addDays = (days: number): string => {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + days);
  return date.toISOString();
};

async function login(request: APIRequestContext, email: string, password: string) {
  const response = await request.post(`${apiUrl}/auth/login`, {
    data: { email, password },
  });
  expect(response.ok()).toBeTruthy();
  return response.json();
}

async function authHeaders(request: APIRequestContext, role: 'guest' | 'admin' = 'guest') {
  const session =
    role === 'admin'
      ? await login(request, 'admin@hotel.test', 'Admin123')
      : await login(request, 'guest@hotel.test', 'Guest123');
  return {
    Authorization: `Bearer ${session.token}`,
    session,
  };
}

async function firstHotel(request: APIRequestContext) {
  const response = await request.get(`${apiUrl}/hotels`);
  expect(response.ok()).toBeTruthy();
  const hotels = await response.json();
  expect(hotels.length).toBeGreaterThan(0);
  return hotels[0];
}

async function firstRoom(request: APIRequestContext) {
  const response = await request.get(`${apiUrl}/rooms`);
  expect(response.ok()).toBeTruthy();
  const rooms = await response.json();
  expect(rooms.length).toBeGreaterThan(0);
  return rooms[0];
}

async function openBookingPage(page: Page, request: APIRequestContext) {
  const { session } = await authHeaders(request, 'guest');
  const hotel = await firstHotel(request);
  await page.addInitScript(({ token, userId, role }) => {
    localStorage.setItem('auth_token', token);
    localStorage.setItem('user_id', userId);
    localStorage.setItem('user_role', role);
  }, {
    token: session.token,
    userId: session.user.id,
    role: session.user.role,
  });
  await page.goto(`/booking/${hotel._id}`);
  await expect(page.getByTestId('room-option').first()).toBeVisible();
  return hotel;
}

type E2ECase = {
  name: string;
  run: (args: { page: Page; request: APIRequestContext }) => Promise<void>;
};

const e2eCases: E2ECase[] = [
  { name: 'public hotels endpoint returns at least one hotel', run: async ({ request }) => expect((await (await request.get(`${apiUrl}/hotels`)).json()).length).toBeGreaterThan(0) },
  { name: 'public hotels expose name location and rating', run: async ({ request }) => { const hotel = await firstHotel(request); expect(hotel).toEqual(expect.objectContaining({ name: expect.any(String), location: expect.any(String) })); expect(Number(hotel.rating)).toBeGreaterThanOrEqual(0); } },
  { name: 'public hotel detail returns same id', run: async ({ request }) => { const hotel = await firstHotel(request); const response = await request.get(`${apiUrl}/hotels/${hotel._id}`); expect(response.status()).toBe(200); expect((await response.json())._id).toBe(hotel._id); } },
  { name: 'public locations endpoint returns array', run: async ({ request }) => { const response = await request.get(`${apiUrl}/hotels/locations`); expect(response.status()).toBe(200); expect(Array.isArray(await response.json())).toBe(true); } },
  { name: 'hotel detail rejects invalid id format', run: async ({ request }) => expect((await request.get(`${apiUrl}/hotels/not-a-mongo-id`)).status()).toBeGreaterThanOrEqual(400) },
  { name: 'public rooms endpoint returns inventory', run: async ({ request }) => expect((await (await request.get(`${apiUrl}/rooms`)).json()).length).toBeGreaterThan(0) },
  { name: 'room payload exposes capacity and totalRooms', run: async ({ request }) => { const room = await firstRoom(request); expect(room.capacity).toBeGreaterThan(0); expect(room.totalRooms).toBeGreaterThan(0); } },
  { name: 'rooms by hotel returns only requested hotel rooms', run: async ({ request }) => { const hotel = await firstHotel(request); const response = await request.get(`${apiUrl}/rooms/hotel/${hotel._id}`); expect(response.status()).toBe(200); expect((await response.json()).every((room: any) => room.hotelId === hotel._id)).toBe(true); } },
  { name: 'room search by hotel returns list', run: async ({ request }) => { const hotel = await firstHotel(request); const response = await request.get(`${apiUrl}/rooms/search?hotelId=${hotel._id}`); expect(response.status()).toBe(200); expect(Array.isArray(await response.json())).toBe(true); } },
  { name: 'room search by capacity returns rooms that can sleep guests', run: async ({ request }) => { const response = await request.get(`${apiUrl}/rooms/search?minCapacity=2`); expect(response.status()).toBe(200); expect((await response.json()).every((room: any) => room.capacity >= 2)).toBe(true); } },
  { name: 'room search by price range returns bounded prices', run: async ({ request }) => { const response = await request.get(`${apiUrl}/rooms/search?minPrice=50&maxPrice=500`); expect(response.status()).toBe(200); expect((await response.json()).every((room: any) => room.basePrice >= 50 && room.basePrice <= 500)).toBe(true); } },
  { name: 'room search by amenity returns matching amenities', run: async ({ request }) => { const response = await request.get(`${apiUrl}/rooms/search?amenities=wifi`); expect(response.status()).toBe(200); expect((await response.json()).every((room: any) => room.amenities.includes('wifi'))).toBe(true); } },
  { name: 'available rooms requires query params', run: async ({ request }) => expect((await request.get(`${apiUrl}/rooms/available`)).status()).toBe(400) },
  { name: 'available rooms returns rooms for valid dates', run: async ({ request }) => { const hotel = await firstHotel(request); const response = await request.get(`${apiUrl}/rooms/available?hotelId=${hotel._id}&checkInDate=${addDays(10)}&checkOutDate=${addDays(12)}`); expect(response.status()).toBe(200); expect(Array.isArray(await response.json())).toBe(true); } },
  { name: 'rooms by type requires query params', run: async ({ request }) => expect((await request.get(`${apiUrl}/rooms/by-type`)).status()).toBe(400) },
  { name: 'rooms by type and hotel returns requested type', run: async ({ request }) => { const room = await firstRoom(request); const response = await request.get(`${apiUrl}/rooms/by-type?type=${room.type}&hotelId=${room.hotelId}`); expect(response.status()).toBe(200); expect((await response.json()).every((item: any) => item.type === room.type)).toBe(true); } },
  { name: 'booking availability returns room-type counts', run: async ({ request }) => { const hotel = await firstHotel(request); const response = await request.get(`${apiUrl}/bookings/availability/${hotel._id}?checkInDate=${addDays(14)}&checkOutDate=${addDays(16)}`); expect(response.status()).toBe(200); expect(typeof await response.json()).toBe('object'); } },
  { name: 'booking availability rejects invalid date range', run: async ({ request }) => { const hotel = await firstHotel(request); expect((await request.get(`${apiUrl}/bookings/availability/${hotel._id}?checkInDate=${addDays(16)}&checkOutDate=${addDays(14)}`)).status()).toBeGreaterThanOrEqual(400); } },
  { name: 'promotions endpoint returns array', run: async ({ request }) => { const response = await request.get(`${apiUrl}/promotions`); expect(response.status()).toBe(200); expect(Array.isArray(await response.json())).toBe(true); } },
  { name: 'promotion by type family-discount returns family promotions', run: async ({ request }) => { const response = await request.get(`${apiUrl}/promotions/type/family-discount`); expect(response.status()).toBe(200); expect(Array.isArray(await response.json())).toBe(true); } },
  { name: 'public policy endpoint returns hotel policy', run: async ({ request }) => { const hotel = await firstHotel(request); const response = await request.get(`${apiUrl}/operations/public/policies/${hotel._id}`); expect(response.status()).toBe(200); expect(await response.json()).toEqual(expect.objectContaining({ hotelId: hotel._id })); } },
  { name: 'public rate plans endpoint returns list', run: async ({ request }) => { const hotel = await firstHotel(request); const response = await request.get(`${apiUrl}/operations/public/rate-plans?hotelId=${hotel._id}`); expect(response.status()).toBe(200); expect(Array.isArray(await response.json())).toBe(true); } },
  { name: 'guest login succeeds with seeded account', run: async ({ request }) => { const session = await login(request, 'guest@hotel.test', 'Guest123'); expect(session.token).toEqual(expect.any(String)); expect(session.user.role).toBe('user'); } },
  { name: 'admin login succeeds with seeded account', run: async ({ request }) => { const session = await login(request, 'admin@hotel.test', 'Admin123'); expect(session.token).toEqual(expect.any(String)); expect(session.user.role).toBe('admin'); } },
  { name: 'login rejects wrong password', run: async ({ request }) => expect((await request.post(`${apiUrl}/auth/login`, { data: { email: 'guest@hotel.test', password: 'Wrong123' } })).status()).toBe(401) },
  { name: 'login contract rejects malformed email', run: async ({ request }) => expect((await request.post(`${apiUrl}/auth/login`, { data: { email: 'bad', password: 'Guest123' } })).status()).toBe(400) },
  { name: 'protected booking creation requires auth', run: async ({ request }) => expect((await request.post(`${apiUrl}/bookings`, { data: {} })).status()).toBe(401) },
  { name: 'guest cannot access admin booking list', run: async ({ request }) => { const { Authorization } = await authHeaders(request, 'guest'); expect((await request.get(`${apiUrl}/bookings`, { headers: { Authorization } })).status()).toBe(403); } },
  { name: 'admin can access booking list', run: async ({ request }) => { const { Authorization } = await authHeaders(request, 'admin'); expect((await request.get(`${apiUrl}/bookings`, { headers: { Authorization } })).status()).toBe(200); } },
  { name: 'guest profile upsert requires auth', run: async ({ request }) => expect((await request.post(`${apiUrl}/operations/guest-profiles`, { data: {} })).status()).toBe(401) },
  { name: 'guest profile upsert accepts authenticated guest data', run: async ({ request }) => { const { Authorization } = await authHeaders(request, 'guest'); const response = await request.post(`${apiUrl}/operations/guest-profiles`, { headers: { Authorization }, data: { fullName: 'QA Guest', email: 'guest@hotel.test', phone: '+59170000000', country: 'Bolivia' } }); expect([200, 201]).toContain(response.status()); } },
  { name: 'guest cannot access admin metrics', run: async ({ request }) => { const { Authorization } = await authHeaders(request, 'guest'); expect((await request.get(`${apiUrl}/operations/metrics`, { headers: { Authorization } })).status()).toBe(403); } },
  { name: 'admin can access operations metrics', run: async ({ request }) => { const { Authorization } = await authHeaders(request, 'admin'); expect((await request.get(`${apiUrl}/operations/metrics`, { headers: { Authorization } })).status()).toBe(200); } },
  { name: 'payment webhook rejects missing provider intent', run: async ({ request }) => expect((await request.post(`${apiUrl}/operations/payments/webhook`, { data: {} })).status()).toBe(400) },
  { name: 'admin physical rooms endpoint returns array', run: async ({ request }) => { const { Authorization } = await authHeaders(request, 'admin'); const response = await request.get(`${apiUrl}/operations/physical-rooms`, { headers: { Authorization } }); expect(response.status()).toBe(200); expect(Array.isArray(await response.json())).toBe(true); } },

  { name: 'home page renders hotel booking brand', run: async ({ page }) => { await page.goto('/'); await expect(page.getByText('Hotel Booking').first()).toBeVisible(); } },
  { name: 'booking page renders hotel hero and rooms', run: async ({ page, request }) => { await openBookingPage(page, request); await expect(page.getByRole('heading', { name: 'Rooms' })).toBeVisible(); await expect(page.getByTestId('room-option').first()).toBeVisible(); } },
  { name: 'booking page renders date controls', run: async ({ page, request }) => { await openBookingPage(page, request); await expect(page.getByLabel('Arrival Date')).toBeVisible(); await expect(page.getByLabel('Departure Date')).toBeVisible(); } },
  { name: 'booking page renders rate plans', run: async ({ page, request }) => { await openBookingPage(page, request); await expect(page.getByText('Rate plan')).toBeVisible(); await expect(page.getByRole('button', { name: /Breakfast included/ })).toBeVisible(); } },
  { name: 'booking page renders promotions', run: async ({ page, request }) => { await openBookingPage(page, request); await expect(page.getByText('Promotions')).toBeVisible(); } },
  { name: 'booking page starts with empty selection summary', run: async ({ page, request }) => { await openBookingPage(page, request); await expect(page.getByText('No room selected')).toBeVisible(); } },
  { name: 'room increment updates visible quantity', run: async ({ page, request }) => { await openBookingPage(page, request); const addButton = page.locator('[data-testid="increment-room"]:not([disabled])').first(); const roomCard = addButton.locator('xpath=ancestor::*[@data-testid="room-option"][1]'); await addButton.click(); await expect(roomCard).toContainText('Selected'); } },
  { name: 'room increment updates selection summary', run: async ({ page, request }) => { await openBookingPage(page, request); await page.locator('[data-testid="increment-room"]:not([disabled])').first().click(); await expect(page.getByText('1 room selected')).toBeVisible(); } },
  { name: 'book now without room shows validation snackbar', run: async ({ page, request }) => { await openBookingPage(page, request); await page.getByTestId('book-now').click(); await expect(page.getByText('Please select at least one room')).toBeVisible(); } },
  { name: 'book now with room opens checkout modal', run: async ({ page, request }) => { await openBookingPage(page, request); await page.locator('[data-testid="increment-room"]:not([disabled])').first().click(); await page.getByTestId('book-now').click(); await expect(page.getByTestId('checkout-modal')).toBeVisible(); } },
  { name: 'checkout modal shows guest information section', run: async ({ page, request }) => { await openBookingPage(page, request); await page.locator('[data-testid="increment-room"]:not([disabled])').first().click(); await page.getByTestId('book-now').click(); await expect(page.getByText('Guest information')).toBeVisible(); } },
  { name: 'checkout modal blocks invalid card number', run: async ({ page, request }) => { await openBookingPage(page, request); await page.locator('[data-testid="increment-room"]:not([disabled])').first().click(); await page.getByTestId('book-now').click(); await page.getByTestId('guest-name').fill('QA Guest'); await page.getByTestId('guest-email').fill('guest@hotel.test'); await page.getByTestId('guest-phone').fill('70000000'); await page.getByTestId('document-id').fill('QA-123'); await page.getByTestId('accept-policy-control').click(); await page.getByTestId('card-name').fill('QA Guest'); await page.getByTestId('card-number').fill('4111 1111 1111 1112'); await page.getByTestId('expiry-month').selectOption('12'); await page.getByTestId('expiry-year').selectOption(String(new Date().getFullYear() + 1)); await page.getByTestId('card-cvv').fill('123'); await page.getByTestId('confirm-checkout').click(); await expect(page.getByText('Enter a valid card number.')).toBeVisible(); } },
  { name: 'checkout pay-at-hotel reaches review step', run: async ({ page, request }) => { await openBookingPage(page, request); await page.locator('[data-testid="increment-room"]:not([disabled])').first().click(); await page.getByTestId('book-now').click(); await page.getByTestId('guest-name').fill('QA Guest'); await page.getByTestId('guest-email').fill('guest@hotel.test'); await page.getByTestId('guest-phone').fill('70000000'); await page.getByTestId('document-id').fill('QA-123'); await page.getByTestId('accept-policy-control').click(); await page.getByTestId('payment-cash').click(); await page.getByTestId('confirm-checkout').click(); await expect(page.getByTestId('payment-review')).toBeVisible(); } },
  { name: 'admin route is reachable for admin role', run: async ({ page, request }) => { const { session } = await authHeaders(request, 'admin'); await page.addInitScript(({ token, userId, role }) => { localStorage.setItem('auth_token', token); localStorage.setItem('user_id', userId); localStorage.setItem('user_role', role); }, { token: session.token, userId: session.user.id, role: session.user.role }); await page.goto('/admin'); await expect(page).toHaveURL(/admin/); } },
  { name: 'mobile booking layout keeps room cards visible', run: async ({ page, request }) => { await page.setViewportSize({ width: 390, height: 844 }); await openBookingPage(page, request); await expect(page.getByTestId('room-option').first()).toBeVisible(); } },
];

test.describe('hotel system e2e quality gate', () => {
  for (const e2eCase of e2eCases) {
    test(e2eCase.name, async ({ page, request }) => {
      await e2eCase.run({ page, request });
    });
  }

  test('e2e quality gate contains exactly 50 focused cases', () => {
    expect(e2eCases).toHaveLength(50);
  });
});
