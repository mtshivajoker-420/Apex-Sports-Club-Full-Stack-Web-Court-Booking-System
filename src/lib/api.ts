import type {
  AdminOverview,
  AdminUser,
  Booking,
  Court,
  MemberUser,
  PaymentMethod,
  PaymentRecord,
} from '../types';

async function requestJson<T>(
  url: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  getCourts: (sport?: string, status?: string) => {
    const params = new URLSearchParams();
    if (sport && sport !== 'ALL') params.set('sport', sport);
    if (status && status !== 'ALL') params.set('status', status);
    const qs = params.toString();
    return requestJson<{ courts: Court[] }>(`/api/courts${qs ? `?${qs}` : ''}`);
  },

  getSlotAvailability: (courtId: number, date: string) =>
    requestJson<{ standardSlots: string[]; bookedSlots: string[] }>(
      `/api/bookings/availability?courtId=${encodeURIComponent(courtId)}&date=${encodeURIComponent(date)}`
    ),

  registerMember: (payload: {
    fullName: string;
    email: string;
    phone: string;
    username: string;
    password: string;
  }) =>
    requestJson<{ token: string; role: 'member'; user: MemberUser }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  loginMember: (username: string, password: string) =>
    requestJson<{ token: string; role: 'member'; user: MemberUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),

  forgotPassword: (username: string, email: string, newPassword: string) =>
    requestJson<{ message: string }>('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ username, email, newPassword }),
    }),

  getAdminStatus: () =>
    requestJson<{ requiresSetup: boolean; mode: 'env_passcode' | 'claim_required' | 'claimed' }>(
      '/api/auth/admin/status'
    ),

  claimAdmin: (payload: {
    fullName: string;
    username: string;
    email: string;
    password: string;
  }) =>
    requestJson<{ token: string; role: 'admin'; admin: AdminUser }>('/api/auth/admin/claim', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  loginAdmin: (username: string, password: string) =>
    requestJson<{ token: string; role: 'admin'; admin: AdminUser }>('/api/auth/admin/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),

  getMyBookings: (token: string) =>
    requestJson<{ bookings: Booking[] }>('/api/bookings/my', {}, token),

  createBooking: (
    token: string,
    payload: {
      courtId: number;
      bookingDate: string;
      timeSlot: string;
      paymentMethod: PaymentMethod;
      accountRef: string;
      notes: string;
    }
  ) =>
    requestJson<{ booking: Booking }>(
      '/api/bookings',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    ),

  cancelBooking: (token: string, bookingId: number) =>
    requestJson<{ message: string }>(
      `/api/bookings/${bookingId}/cancel`,
      { method: 'POST' },
      token
    ),

  getAdminOverview: (token: string) =>
    requestJson<AdminOverview>('/api/admin/overview', {}, token),

  getAdminBookings: (token: string) =>
    requestJson<{ bookings: Booking[] }>('/api/admin/bookings', {}, token),

  updateBookingStatus: (token: string, bookingId: number, status: 'APPROVED' | 'REJECTED') =>
    requestJson<{ message: string }>(
      `/api/admin/bookings/${bookingId}/status`,
      { method: 'PATCH', body: JSON.stringify({ status }) },
      token
    ),

  addCourt: (
    token: string,
    payload: {
      courtNumber: string;
      courtName: string;
      sportType: string;
      courtType: string;
      pricePerHour: number;
      availabilityStatus: string;
      description: string;
    }
  ) =>
    requestJson<{ court: Court }>(
      '/api/admin/courts',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    ),

  updateCourt: (
    token: string,
    courtId: number,
    payload: {
      courtNumber: string;
      courtName: string;
      sportType: string;
      courtType: string;
      pricePerHour: number;
      availabilityStatus: string;
      description: string;
    }
  ) =>
    requestJson<{ court: Court }>(
      `/api/admin/courts/${courtId}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      token
    ),

  deleteCourt: (token: string, courtId: number) =>
    requestJson<{ message: string }>(
      `/api/admin/courts/${courtId}`,
      { method: 'DELETE' },
      token
    ),

  getAdminUsers: (token: string) =>
    requestJson<{ users: MemberUser[] }>('/api/admin/users', {}, token),

  updateUserStatus: (token: string, userId: number, status: 'ACTIVE' | 'SUSPENDED') =>
    requestJson<{ message: string }>(
      `/api/admin/users/${userId}/status`,
      { method: 'PATCH', body: JSON.stringify({ status }) },
      token
    ),

  deleteUser: (token: string, userId: number) =>
    requestJson<{ message: string }>(
      `/api/admin/users/${userId}`,
      { method: 'DELETE' },
      token
    ),

  getAdminPayments: (token: string) =>
    requestJson<{ payments: PaymentRecord[] }>('/api/admin/payments', {}, token),
};
