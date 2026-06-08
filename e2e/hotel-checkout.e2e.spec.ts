import { expect, test, type APIRequestContext, type Page } from '@playwright/test';

const apiUrl = process.env.E2E_API_URL || 'http://localhost:3333/api/v1';

async function loginAsGuest(page: Page, request: APIRequestContext) {
  const response = await request.post(`${apiUrl}/auth/login`, {
    data: { email: 'guest@hotel.test', password: 'Guest123' },
  });
  expect(response.ok()).toBeTruthy();
  const session = await response.json();

  await page.addInitScript(({ token, userId, role }) => {
    localStorage.setItem('auth_token', token);
    localStorage.setItem('user_id', userId);
    localStorage.setItem('user_role', role);
  }, {
    token: session.token,
    userId: session.user.id,
    role: session.user.role,
  });

  return session;
}

async function firstHotelId(request: APIRequestContext) {
  const response = await request.get(`${apiUrl}/hotels`);
  expect(response.ok()).toBeTruthy();
  const hotels = await response.json();
  expect(hotels.length).toBeGreaterThan(0);
  return hotels[0]._id;
}

async function openCheckout(page: Page, request: APIRequestContext) {
  await loginAsGuest(page, request);
  const hotelId = await firstHotelId(request);
  await page.goto(`/booking/${hotelId}`);
  await expect(page.getByTestId('room-option').first()).toBeVisible();
  await page.locator('[data-testid="increment-room"]:not([disabled])').first().click();
  await page.getByTestId('book-now').click();
  await expect(page.getByTestId('checkout-modal')).toBeVisible();
}

async function fillGuestBasics(page: Page) {
  await page.getByTestId('guest-name').fill('Guest Checkout QA');
  await page.getByTestId('guest-email').fill('guest@hotel.test');
  await page.getByTestId('phone-country-code').selectOption('+591');
  await page.getByTestId('guest-phone').fill('70000000');
  await page.getByTestId('document-id').fill('QA-123456');
  await page.getByTestId('guest-country').selectOption('Bolivia');
  await page.getByTestId('accept-policy-control').click();
}

async function fillValidCard(page: Page) {
  await page.getByTestId('card-name').fill('Guest Checkout QA');
  await page.getByTestId('card-number').fill('4242 4242 4242 4242');
  await page.getByTestId('expiry-month').selectOption('12');
  await page.getByTestId('expiry-year').selectOption(String(new Date().getFullYear() + 1));
  await page.getByTestId('card-cvv').fill('123');
}

test.describe('hotel checkout essentials', () => {
  test('blocks invalid card numbers before review or payment', async ({ page, request }) => {
    await openCheckout(page, request);
    await fillGuestBasics(page);

    await page.getByTestId('card-name').fill('Guest Checkout QA');
    await page.getByTestId('card-number').fill('4111 1111 1111 1112');
    await page.getByTestId('expiry-month').selectOption('12');
    await page.getByTestId('expiry-year').selectOption(String(new Date().getFullYear() + 1));
    await page.getByTestId('card-cvv').fill('123');
    await page.getByTestId('confirm-checkout').click();

    await expect(page.getByText('Enter a valid card number.')).toBeVisible();
    await expect(page.getByTestId('payment-review')).toHaveCount(0);
  });

  test('requires final review before creating a paid confirmed booking', async ({ page, request }) => {
    await openCheckout(page, request);
    await fillGuestBasics(page);
    await fillValidCard(page);

    await page.getByTestId('confirm-checkout').click();
    await expect(page.getByTestId('payment-review')).toBeVisible();
    await expect(page.getByTestId('confirm-checkout')).toContainText('Confirm final payment');
    await expect(page.getByText('payment approved')).toHaveCount(0);

    await page.getByTestId('confirm-checkout').click();
    await expect(page.getByText('payment approved')).toBeVisible();
    await expect(page.getByTestId('checkout-modal')).toHaveCount(0);
  });

  test('supports pay-at-hotel reservations with policy acceptance and review', async ({ page, request }) => {
    await openCheckout(page, request);
    await fillGuestBasics(page);
    await page.getByTestId('payment-cash').click();
    await page.getByTestId('confirm-checkout').click();

    const review = page.getByTestId('payment-review');
    await expect(review).toBeVisible();
    await expect(review).toContainText('Payment method: pay at hotel');

    await page.getByTestId('confirm-checkout').click();
    await expect(page.getByText('payment is pending at the hotel')).toBeVisible();
  });
});
