import { useCallback, useEffect, useState } from 'react';
import {
  CalendarCheck,
  Check,
  IndianRupee,
  LogOut,
  RefreshCw,
  Shield,
  Trash2,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { api } from '../lib/api';
import { formatINR } from '../lib/currency';
import type { AdminOverview, AdminUser, Booking, Court, MemberUser, PaymentRecord } from '../types';
import { CourtCatalog } from './CourtCatalog';

interface AdminConsoleProps {
  token: string;
  admin: AdminUser;
  courts: Court[];
  onRefreshCourts: () => void;
  onLogout: () => void;
}

type AdminTab = 'bookings' | 'courts' | 'users' | 'revenue';

export function AdminConsole({
  token,
  admin,
  courts,
  onRefreshCourts,
  onLogout,
}: AdminConsoleProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('bookings');
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [users, setUsers] = useState<MemberUser[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [bookingStatusFilter, setBookingStatusFilter] = useState<string>('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ov, bk, us, py] = await Promise.all([
        api.getAdminOverview(token),
        api.getAdminBookings(token),
        api.getAdminUsers(token),
        api.getAdminPayments(token),
      ]);
      setOverview(ov);
      setBookings(bk.bookings);
      setUsers(us.users);
      setPayments(py.payments);
      onRefreshCourts();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin data.');
    } finally {
      setLoading(false);
    }
  }, [token, onRefreshCourts]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const handleBookingDecision = async (booking: Booking, status: 'APPROVED' | 'REJECTED') => {
    setError(null);
    setNotice(null);
    try {
      const res = await api.updateBookingStatus(token, booking.booking_id, status);
      setNotice(`${booking.booking_code}: ${res.message}`);
      await loadAdminData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed.');
    }
  };

  const handleToggleUserStatus = async (u: MemberUser) => {
    setError(null);
    setNotice(null);
    const nextStatus = u.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    try {
      const res = await api.updateUserStatus(token, u.user_id, nextStatus);
      setNotice(`@${u.username}: ${res.message}`);
      await loadAdminData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update user.');
    }
  };

  const handleDeleteUser = async (u: MemberUser) => {
    setError(null);
    setNotice(null);
    try {
      const res = await api.deleteUser(token, u.user_id);
      setNotice(`@${u.username}: ${res.message}`);
      await loadAdminData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete user.');
    }
  };

  const filteredBookings = bookings.filter(
    (b) => bookingStatusFilter === 'ALL' || b.booking_status === bookingStatusFilter
  );

  const navItems: Array<{ id: AdminTab; label: string; icon: typeof CalendarCheck }> = [
    { id: 'bookings', label: 'Bookings & Approvals', icon: CalendarCheck },
    { id: 'courts', label: 'Manage Courts', icon: Trophy },
    { id: 'users', label: 'Manage Users', icon: Users },
    { id: 'revenue', label: 'History & Revenue', icon: IndianRupee },
  ];

  return (
    <div className="min-h-screen bg-[#F4F7FA] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full lg:w-64 bg-[#0F2942] text-white shrink-0 flex flex-col justify-between">
        <div>
          <div className="px-6 py-5 border-b border-white/10">
            <div className="flex items-center gap-2 font-display text-2xl font-bold tracking-tight">
              <Shield className="w-5 h-5 text-[#109E59]" />
              <span>Admin Console</span>
            </div>
            <div className="text-xs text-slate-300 mt-1 truncate">
              {admin.full_name} · @{admin.username}
            </div>
          </div>

          <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-[#109E59] text-white font-semibold'
                      : 'text-slate-200 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-white/10 hidden lg:block">
          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-white/10 hover:bg-red-600 rounded-lg transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between gap-4">
          <div className="text-sm font-medium text-[#5C6E80] truncate">
            Administration /{' '}
            <span className="font-semibold text-[#0F2942]">
              {navItems.find((n) => n.id === activeTab)?.label}
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={loadAdminData}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#0F2942] border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="lg:hidden px-3 py-2 text-xs font-semibold text-red-700 border border-red-200 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
            >
              Logout
            </button>
          </div>
        </header>

        <main className="flex-1 p-6 max-w-7xl w-full mx-auto space-y-6">
          {/* KPI Row */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-semibold text-[#5C6E80]">Total Registered Users</div>
              <div className="font-mono text-3xl font-bold text-[#0F2942] mt-1.5 tabular-nums">
                {overview ? overview.totalUsers : '—'}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-semibold text-[#5C6E80]">Total Courts</div>
              <div className="font-mono text-3xl font-bold text-[#0F2942] mt-1.5 tabular-nums">
                {overview ? overview.totalCourts : '—'}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-semibold text-[#5C6E80]">Total Bookings</div>
              <div className="font-mono text-3xl font-bold text-[#0F2942] mt-1.5 tabular-nums">
                {overview ? overview.totalBookings : '—'}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-semibold text-[#5C6E80]">Total Collected Revenue</div>
              <div className="font-mono text-3xl font-bold text-[#109E59] mt-1.5 tabular-nums">
                {overview ? formatINR(overview.totalRevenue) : '—'}
              </div>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
              {error}
            </div>
          )}
          {notice && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800">
              {notice}
            </div>
          )}

          {activeTab === 'bookings' && (
            <div className="space-y-4">
              <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
                  {(['ALL', 'PENDING', 'CONFIRMED', 'APPROVED', 'REJECTED', 'CANCELLED'] as const).map(
                    (st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setBookingStatusFilter(st)}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          bookingStatusFilter === st
                            ? 'bg-white text-[#0F2942] shadow-xs'
                            : 'text-[#5C6E80] hover:text-[#0F2942]'
                        }`}
                      >
                        {st}
                      </button>
                    )
                  )}
                </div>
              </div>

              {loading ? (
                <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-10 rounded bg-slate-100 animate-pulse" />
                  ))}
                </div>
              ) : (
                <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#0F2942] text-white text-xs">
                        <th className="py-3 px-4 font-semibold">Code</th>
                        <th className="py-3 px-4 font-semibold">Member</th>
                        <th className="py-3 px-4 font-semibold">Court</th>
                        <th className="py-3 px-4 font-semibold">Date &amp; Slot</th>
                        <th className="py-3 px-4 font-semibold text-right">Amount</th>
                        <th className="py-3 px-4 font-semibold">Status</th>
                        <th className="py-3 px-4 font-semibold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {filteredBookings.map((b) => {
                        const statusClass =
                          b.booking_status === 'CONFIRMED' || b.booking_status === 'APPROVED'
                            ? 'text-[#109E59] font-semibold'
                            : b.booking_status === 'PENDING'
                              ? 'text-amber-600 font-semibold'
                              : 'text-red-600 font-semibold';
                        return (
                          <tr key={b.booking_id} className="hover:bg-slate-50/80">
                            <td className="py-3 px-4 font-mono text-xs font-semibold text-[#0F2942] tabular-nums whitespace-nowrap">
                              {b.booking_code}
                            </td>
                            <td className="py-3 px-4">
                              <div className="font-medium text-[#122438]">{b.user_full_name}</div>
                              <div className="text-xs text-[#5C6E80]">@{b.username}</div>
                            </td>
                            <td className="py-3 px-4">
                              <div className="font-medium text-[#122438]">
                                {b.court_number} · {b.court_name}
                              </div>
                              <div className="text-xs text-[#5C6E80]">{b.sport_type}</div>
                            </td>
                            <td className="py-3 px-4 font-mono text-xs tabular-nums whitespace-nowrap">
                              {b.booking_date} · {b.time_slot}
                            </td>
                            <td className="py-3 px-4 font-mono font-semibold text-right tabular-nums whitespace-nowrap">
                              {formatINR(b.total_price)}
                            </td>
                            <td className={`py-3 px-4 text-xs whitespace-nowrap ${statusClass}`}>
                              {b.booking_status}
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleBookingDecision(b, 'APPROVED')}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-[#109E59] hover:bg-[#0C844A] rounded-md cursor-pointer"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Approve</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleBookingDecision(b, 'REJECTED')}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-red-700 border border-red-200 hover:bg-red-50 rounded-md cursor-pointer"
                                >
                                  <X className="w-3.5 h-3.5" />
                                  <span>Reject</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeTab === 'courts' && (
            <CourtCatalog
              courts={courts}
              adminMode
              adminToken={token}
              onCourtsChanged={loadAdminData}
            />
          )}

          {activeTab === 'users' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#0F2942] text-white text-xs">
                    <th className="py-3 px-4 font-semibold">ID</th>
                    <th className="py-3 px-4 font-semibold">Full Name</th>
                    <th className="py-3 px-4 font-semibold">Username</th>
                    <th className="py-3 px-4 font-semibold">Contact</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {users.map((u) => (
                    <tr key={u.user_id} className="hover:bg-slate-50/80">
                      <td className="py-3 px-4 font-mono text-xs tabular-nums">#{u.user_id}</td>
                      <td className="py-3 px-4 font-medium text-[#122438]">{u.full_name}</td>
                      <td className="py-3 px-4 font-mono text-xs text-[#5C6E80]">@{u.username}</td>
                      <td className="py-3 px-4 text-xs text-[#5C6E80]">
                        <div>{u.email}</div>
                        <div className="font-mono">{u.phone}</div>
                      </td>
                      <td
                        className={`py-3 px-4 text-xs font-semibold ${
                          u.status === 'ACTIVE' ? 'text-[#109E59]' : 'text-red-600'
                        }`}
                      >
                        {u.status}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleToggleUserStatus(u)}
                            className="px-3 py-1.5 text-xs font-semibold text-[#0F2942] border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer"
                          >
                            {u.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteUser(u)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-red-700 border border-red-200 rounded-md hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Remove</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'revenue' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#0F2942] text-white text-xs">
                    <th className="py-3 px-4 font-semibold">Txn Ref</th>
                    <th className="py-3 px-4 font-semibold">Booking Code</th>
                    <th className="py-3 px-4 font-semibold">Member</th>
                    <th className="py-3 px-4 font-semibold">Court</th>
                    <th className="py-3 px-4 font-semibold">Method</th>
                    <th className="py-3 px-4 font-semibold text-right">Amount</th>
                    <th className="py-3 px-4 font-semibold">Payment Status</th>
                    <th className="py-3 px-4 font-semibold">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {payments.map((p) => (
                    <tr key={p.payment_id} className="hover:bg-slate-50/80">
                      <td className="py-3 px-4 font-mono text-xs font-semibold text-[#0F2942] tabular-nums">
                        {p.transaction_ref}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs tabular-nums">{p.booking_code}</td>
                      <td className="py-3 px-4 font-medium">{p.member_name}</td>
                      <td className="py-3 px-4 text-[#5C6E80]">{p.court_name}</td>
                      <td className="py-3 px-4 text-xs font-mono">{p.payment_method}</td>
                      <td className="py-3 px-4 font-mono font-semibold text-right tabular-nums">
                        {formatINR(p.amount)}
                      </td>
                      <td
                        className={`py-3 px-4 text-xs font-semibold ${
                          p.payment_status === 'PAID' ? 'text-[#109E59]' : 'text-red-600'
                        }`}
                      >
                        {p.payment_status}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-[#5C6E80] tabular-nums">
                        {p.paid_at}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
