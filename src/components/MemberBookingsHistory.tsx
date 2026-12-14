import { useState } from 'react';
import { Receipt, XCircle } from 'lucide-react';
import { api } from '../lib/api';
import { formatINR } from '../lib/currency';
import type { Booking } from '../types';

interface MemberBookingsHistoryProps {
  token: string;
  bookings: Booking[];
  loading: boolean;
  onBookingsChanged: () => void;
  onNavigateBook: () => void;
}

export function MemberBookingsHistory({
  token,
  bookings,
  loading,
  onBookingsChanged,
  onNavigateBook,
}: MemberBookingsHistoryProps) {
  const [filter, setFilter] = useState<'ALL' | 'UPCOMING' | 'PAST' | 'CANCELLED'>('ALL');
  const [activeReceipt, setActiveReceipt] = useState<Booking | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const today = new Date().toISOString().slice(0, 10);

  const visible = bookings.filter((b) => {
    const inactive = b.booking_status === 'CANCELLED' || b.booking_status === 'REJECTED';
    if (filter === 'UPCOMING') return b.booking_date >= today && !inactive;
    if (filter === 'PAST') return b.booking_date < today && !inactive;
    if (filter === 'CANCELLED') return inactive;
    return true;
  });

  const handleCancel = async (b: Booking) => {
    setError(null);
    setNotice(null);
    setBusyId(b.booking_id);
    try {
      const res = await api.cancelBooking(token, b.booking_id);
      setNotice(`${b.booking_code}: ${res.message}`);
      onBookingsChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to cancel booking.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {([
            { id: 'ALL', label: 'All Bookings' },
            { id: 'UPCOMING', label: 'Upcoming' },
            { id: 'PAST', label: 'Previous' },
            { id: 'CANCELLED', label: 'Cancelled / Rejected' },
          ] as const).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setFilter(t.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === t.id
                  ? 'bg-white text-[#0F2942] shadow-xs'
                  : 'text-[#5C6E80] hover:text-[#0F2942]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onNavigateBook}
          className="px-4 py-2 text-xs font-semibold text-white bg-[#109E59] hover:bg-[#0C844A] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
        >
          Book Another Court
        </button>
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

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-10 rounded bg-slate-100 animate-pulse" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <p className="text-sm text-[#5C6E80]">No bookings found in this view.</p>
          <button
            type="button"
            onClick={onNavigateBook}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#109E59] hover:bg-[#0C844A] rounded-lg cursor-pointer"
          >
            Reserve a Court
          </button>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#0F2942] text-white text-xs">
                <th className="py-3 px-4 font-semibold">Booking ID</th>
                <th className="py-3 px-4 font-semibold">Court</th>
                <th className="py-3 px-4 font-semibold">Date</th>
                <th className="py-3 px-4 font-semibold">Time Slot</th>
                <th className="py-3 px-4 font-semibold text-right">Amount</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold">Payment</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {visible.map((b) => {
                const canCancel =
                  b.booking_date >= today &&
                  b.booking_status !== 'CANCELLED' &&
                  b.booking_status !== 'REJECTED';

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
                      <div className="font-medium text-[#122438]">
                        {b.court_number} · {b.court_name}
                      </div>
                      <div className="text-xs text-[#5C6E80]">{b.sport_type}</div>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs tabular-nums whitespace-nowrap">
                      {b.booking_date}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs tabular-nums whitespace-nowrap">
                      {b.time_slot}
                    </td>
                    <td className="py-3 px-4 font-mono text-sm font-semibold text-right tabular-nums whitespace-nowrap">
                      {formatINR(b.total_price)}
                    </td>
                    <td className={`py-3 px-4 text-xs whitespace-nowrap ${statusClass}`}>
                      {b.booking_status}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#5C6E80] whitespace-nowrap">
                      {b.payment_status}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setActiveReceipt(b)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#0F2942] border border-slate-200 rounded-md hover:bg-slate-100 cursor-pointer"
                        >
                          <Receipt className="w-3.5 h-3.5" />
                          <span>Receipt</span>
                        </button>
                        {canCancel && (
                          <button
                            type="button"
                            disabled={busyId === b.booking_id}
                            onClick={() => handleCancel(b)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-red-700 border border-red-200 rounded-md hover:bg-red-50 cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>{busyId === b.booking_id ? 'Cancelling...' : 'Cancel'}</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {activeReceipt && (
        <div className="fixed inset-0 z-50 bg-[#0F2942]/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md p-6 space-y-4">
            <h3 className="font-display text-2xl font-bold text-[#0F2942]">
              Booking Receipt
            </h3>
            <div className="space-y-2.5 text-sm border-t border-b border-slate-200 py-4">
              <div className="flex justify-between">
                <span className="text-[#5C6E80]">Booking ID</span>
                <span className="font-mono font-bold text-[#0F2942] tabular-nums">
                  {activeReceipt.booking_code}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5C6E80]">Transaction Ref</span>
                <span className="font-mono tabular-nums">{activeReceipt.transaction_ref}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5C6E80]">Court</span>
                <span className="font-semibold">
                  {activeReceipt.court_number} · {activeReceipt.court_name}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5C6E80]">Date &amp; Slot</span>
                <span className="font-mono tabular-nums">
                  {activeReceipt.booking_date} · {activeReceipt.time_slot}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5C6E80]">Status</span>
                <span className="font-semibold text-[#0F2942]">
                  {activeReceipt.booking_status} ({activeReceipt.payment_status})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5C6E80]">Total Amount</span>
                <span className="font-mono font-bold text-[#109E59] tabular-nums">
                  {formatINR(activeReceipt.total_price)}
                </span>
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setActiveReceipt(null)}
                className="px-4 py-2 text-sm font-semibold text-white bg-[#0F2942] rounded-lg cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
