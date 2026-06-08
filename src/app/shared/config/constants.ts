export const ROOM_TYPES = {
  'single-1': 'Single Room (1 bed)',
  'single-2': 'Single room for two persons (2 bed)',
  'single-3': 'Single room for three persons (3 bed)',
  'suite-2': 'Suite room for two persons only (1 wide bed)',
  'suite-family':
    'Suite room with an additional bed for a kid (1 wide bed and a small bed)',
} as const;

export const PROMOTION_TYPES = {
  'age-discount': 'Minimum age',
  'family-discount': 'Large families',
} as const;

export const ROOM_CAPACITY = {
  'single-1': 1,
  'single-2': 2,
  'single-3': 3,
  'suite-2': 2,
  'suite-family': 3,
} as const;

export const BOOKING_CONSTRAINTS = {
  MAX_ROOMS: 10,
  MAX_ADVANCE_BOOKING_DAYS: 365,
  MIN_STAY_DAYS: 1,
} as const;

export const VALIDATION_RULES = {
  MIN_PASSWORD_LENGTH: 6,
  MAX_PASSWORD_LENGTH: 128,
  EMAIL_REGEX: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
} as const;

export const UI_CONSTANTS = {
  DEBOUNCE_DELAY: 300,
  LOADING_TIMEOUT: 5000,
  ERROR_DISPLAY_TIME: 5000,
} as const;

export const STORAGE_KEYS = {
  USER_ID: 'user_id',
  USER_ROLE: 'user_role',
  AUTH_TOKEN: 'auth_token',
  USER_PREFERENCES: 'user_preferences',
} as const;
