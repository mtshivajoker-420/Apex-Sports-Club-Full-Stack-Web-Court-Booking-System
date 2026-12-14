import React, { useEffect, useState } from 'react';
import { CheckCircle2, CreditCard, RefreshCw } from 'lucide-react';
import { api } from '../lib/api';
import { formatINR } from '../lib/currency';
import type { Booking, Court, MemberUser, PaymentMethod, SportType } from '../types';
import { CourtImage } from './CourtImage';

interface BookingSchedulerProps {
  token: string;
  user: MemberUser;
  courts: Court[];
  preselectedCourt: Court | null;
  onBookingCreated: () => void;
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function maxDateIso(): string {
  const d = new Date();
  d.setDate(d.getDate() + 60);
  return d.toISOString().slice(0, 10);
}

export function BookingScheduler({
  token,
  user,
  courts,
  preselectedCourt,
  onBookingCreated,
}: BookingSchedulerProps) {
  const [sportType, setSportType] = useState<SportType>(
    preselectedCourt ? preselectedCourt.sport_type : 'BADMINTON'
  );
  const availableCourts = courts.filter(
    (c) => c.sport_type === sportType && c.availability_status === 'AVAILABLE'
  );

  const [selectedCourtId, setSelectedCourtId] = useState<number>(
    preselectedCourt?.court_id || availableCourts[0]?.court_id || 0
  );
  const [bookingDate, setBookingDate] = useState<string>(todayIso());
  const [notes, setNotes] = useState('');

  const [standardSlots, setStandardSlots] = useState<string[]>([]);
  const [bookedSlots, setBookedSlots] = useState<string[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [slotError, setSlotError] = useState<string | null>(null);

  // Payment & Confirmation Modal
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('CREDIT_CARD');
  const [accountRef, setAccountRef] = useState('4532 8810 2294 8891');
  const [submitting, setSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);

  useEffect(() => {
    if (preselectedCourt) {
      setSportType(preselectedCourt.sport_type);
      setSelectedCourtId(preselectedCourt.court_id);
    }
  }, [preselectedCourt]);

  useEffect(() => {
    const list = courts.filter(
      (c) => c.sport_type === sportType && c.availability_status === 'AVAILABLE'
    );
    if (!list.some((c) => c.court_id === selectedCourtId)) {
      setSelectedCourtId(list[0]?.court_id || 0);
    }
  }, [sportType, courts, selectedCourtId]);

  const fetchSlots = async () => {
    if (!selectedCourtId || !bookingDate) return;
    setLoadingSlots(true);
    setSlotError(null);
    setSelectedSlot(null);
    try {
      const res = await api.getSlotAvailability(selectedCourtId, bookingDate);
      setStandardSlots(res.standardSlots);
      setBookedSlots(res.bookedSlots);
    } catch (err) {
      setSlotError(err instanceof Error ? err.message : 'Unable to fetch time slots.');
    } finally {
      setLoadingSlots(false);
    }
  };

  useEffect(() => {
    fetchSlots();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCourtId, bookingDate]);

  const selectedCourt =
    courts.find((c) => c.court_id === selectedCourtId) || availableCourts[0] || null;

  const handlePaymentMethodChange = (method: PaymentMethod) => {
    setPaymentMethod(method);
    if (method === 'UPI') {
      setAccountRef(`${user.username}@okbank`);
    } else if (method === 'CLUB_WALLET') {
      setAccountRef(`WALLET-${user.user_id}001`);
    } else {
      setAccountRef('4532 8810 2294 8891');
    }
  };

  const handleConfirmAndPay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourt || !selectedSlot) return;
    setCheckoutError(null);
    setSubmitting(true);
    try {
      const res = await api.createBooking(token, {
        courtId: selectedCourt.court_id,
        bookingDate,
        timeSlot: selectedSlot,
        paymentMethod,
        accountRef,
        notes,
      });
      setConfirmedBooking(res.booking);
      setNotes('');
      await fetchSlots();
      onBookingCreated();
    } catch (err) {
      setCheckoutError(err instanceof Error ? err.message : 'Booking could not be completed.');
      await fetchSlots();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid lg:grid-cols-12 gap-6 items-start">
      {/* Left Selection Steps */}
      <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#0F2942]">
              Schedule a Court Session
            </h2>
            <p className="text-xs text-[#5C6E80] mt-0.5">
              Select sport, court, date, and an open 1-hour slot. Taken slots are automatically locked.
            </p>
          </div>
          <button
            type="button"
            onClick={fetchSlots}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0F2942] border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh Slots</span>
          </button>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#122438] mb-1.5">
              1. Select Sport Type
            </label>
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
              {(['BADMINTON', 'TENNIS'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSportType(s)}
                  className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    sportType === s
                      ? 'bg-[#0F2942] text-white'
                      : 'text-[#5C6E80] hover:text-[#0F2942]'
                  }`}
                >
                  {s === 'BADMINTON' ? 'Badminton' : 'Tennis'}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#122438] mb-1.5">
              2. Select Available Court
            </label>
            <select
              value={selectedCourtId}
              onChange={(e) => setSelectedCourtId(Number(e.target.value))}
              className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-[#122438]"
            >
              {availableCourts.length === 0 ? (
                <option value={0}>No available {sportType.toLowerCase()} courts</option>
              ) : (
                availableCourts.map((c) => (
                  <option key={c.court_id} value={c.court_id}>
                    {c.court_number} — {c.court_name} ({formatINR(c.price_per_hour)}/hr)
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#122438] mb-1.5">
              3. Booking Date
            </label>
            <input
              type="date"
              min={todayIso()}
              max={maxDateIso()}
              value={bookingDate}
              onChange={(e) => setBookingDate(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#122438] mb-1.5">
              4. Session Notes (Optional)
            </label>
            <input
              type="text"
              maxLength={200}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Doubles match, racket rental needed"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
        </div>

        {/* Time Slots Grid */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#0F2942]">
              5. Choose Available Time Slot ({bookingDate})
            </h3>
            <span className="text-xs text-[#5C6E80]">
              Open slots selectable · Booked slots disabled
            </span>
          </div>

          {slotError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {slotError}
            </div>
          )}

          {loadingSlots ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
              {Array.from({ length: 8 }).map((_, idx) => (
                <div key={idx} className="h-11 rounded-lg bg-slate-100 animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
              {standardSlots.map((slot) => {
                const isBooked = bookedSlots.includes(slot) || !selectedCourt;
                const isSelected = selectedSlot === slot;
                return (
                  <button
                    key={slot}
                    type="button"
                    disabled={isBooked}
                    onClick={() => setSelectedSlot(slot)}
                    className={`px-3 py-2.5 rounded-lg border text-xs font-mono font-medium transition-colors text-center tabular-nums ${
                      isBooked
                        ? 'bg-red-50/70 border-red-200 text-red-600 cursor-not-allowed'
                        : isSelected
                          ? 'bg-[#109E59] border-[#109E59] text-white font-semibold cursor-pointer'
                          : 'bg-emerald-50/50 border-emerald-200 text-[#0F2942] hover:bg-emerald-100/70 cursor-pointer'
                    }`}
                  >
                    <div>{slot}</div>
                    <div className="text-[11px] font-sans mt-0.5">
                      {isBooked ? 'Booked' : isSelected ? 'Selected' : 'Open'}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Right Live Booking Summary */}
      <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <h3 className="font-display text-xl font-bold text-[#0F2942]">Booking Summary</h3>

        {selectedCourt ? (
          <>
            <div className="aspect-[16/10] rounded-lg overflow-hidden bg-slate-100">
              <CourtImage
                src={selectedCourt.image_url}
                alt={selectedCourt.court_name}
                sportType={selectedCourt.sport_type}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between gap-2">
                <span className="text-[#5C6E80]">Court</span>
                <span className="font-semibold text-[#0F2942] text-right">
                  {selectedCourt.court_number} · {selectedCourt.court_name}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#5C6E80]">Surface</span>
                <span className="text-[#122438] text-right">{selectedCourt.court_type}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#5C6E80]">Date</span>
                <span className="font-mono text-[#122438] tabular-nums">{bookingDate}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#5C6E80]">Time Slot</span>
                <span className="font-mono font-semibold text-[#0F2942] tabular-nums">
                  {selectedSlot || 'Not selected'}
                </span>
              </div>
            </div>

            <div className="p-4 rounded-lg bg-[#F4F7FA] border border-slate-200 flex items-center justify-between">
              <span className="text-xs font-semibold text-[#5C6E80] uppercase tracking-wide">
                Total Due
              </span>
              <span className="font-mono text-2xl font-bold text-[#109E59] tabular-nums">
                {formatINR(selectedCourt.price_per_hour)}
              </span>
            </div>

            <button
              type="button"
              disabled={!selectedSlot}
              onClick={() => {
                setCheckoutError(null);
                setConfirmedBooking(null);
                setCheckoutOpen(true);
              }}
              className="w-full py-3 text-sm font-semibold text-white bg-[#109E59] hover:bg-[#0C844A] disabled:bg-slate-200 disabled:text-slate-400 rounded-lg transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              {selectedSlot ? 'Confirm & Proceed to Payment' : 'Select a Time Slot First'}
            </button>
          </>
        ) : (
          <p className="text-sm text-[#5C6E80]">
            No courts are currently available for {sportType.toLowerCase()}.
          </p>
        )}
      </aside>

      {/* Payment & Booking Confirmation Modal */}
      {checkoutOpen && selectedCourt && (
        <div className="fixed inset-0 z-50 bg-[#0F2942]/55 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg overflow-hidden">
            {confirmedBooking ? (
              <div className="p-6 space-y-5">
                <div className="bg-[#109E59] text-white rounded-lg p-5 flex items-start gap-3">
                  <CheckCircle2 className="w-6 h-6 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-display text-2xl font-bold leading-tight">
                      Booking Confirmed
                    </h3>
                    <p className="text-xs text-emerald-50 mt-1">
                      Your court slot has been reserved and payment recorded.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-y-3 gap-x-4 text-sm border border-slate-200 rounded-lg p-4 bg-[#F9FBFD]">
                  <div>
                    <div className="text-xs text-[#5C6E80]">Booking ID</div>
                    <div className="font-mono font-bold text-[#0F2942] tabular-nums">
                      {confirmedBooking.booking_code}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[#5C6E80]">Transaction Ref</div>
                    <div className="font-mono font-semibold text-[#122438] tabular-nums">
                      {confirmedBooking.transaction_ref}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[#5C6E80]">Court</div>
                    <div className="font-semibold text-[#122438]">
                      {confirmedBooking.court_number} · {confirmedBooking.court_name}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[#5C6E80]">Schedule</div>
                    <div className="font-mono text-[#122438] tabular-nums">
                      {confirmedBooking.booking_date} · {confirmedBooking.time_slot}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[#5C6E80]">Amount Paid</div>
                    <div className="font-mono font-bold text-[#109E59] tabular-nums">
                      {formatINR(confirmedBooking.total_price)} ({confirmedBooking.payment_method})
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[#5C6E80]">Status</div>
                    <div className="font-semibold text-[#109E59]">
                      {confirmedBooking.booking_status} · {confirmedBooking.payment_status}
                    </div>
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setCheckoutOpen(false);
                      setConfirmedBooking(null);
                    }}
                    className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0F2942] hover:bg-[#183A5C] rounded-lg cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleConfirmAndPay} className="p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <div className="flex items-center gap-2 text-[#0F2942]">
                    <CreditCard className="w-5 h-5 text-[#109E59]" />
                    <h3 className="font-display text-2xl font-bold">Complete Payment</h3>
                  </div>
                  <div className="font-mono text-xl font-bold text-[#109E59] tabular-nums">
                    {formatINR(selectedCourt.price_per_hour)}
                  </div>
                </div>

                <div className="text-xs text-[#5C6E80] bg-[#F4F7FA] border border-slate-200 rounded-lg p-3.5 space-y-1">
                  <div>
                    <span className="font-semibold text-[#0F2942]">Court:</span>{' '}
                    {selectedCourt.court_number} · {selectedCourt.court_name} ({selectedCourt.sport_type})
                  </div>
                  <div className="font-mono tabular-nums">
                    <span className="font-sans font-semibold text-[#0F2942]">Slot:</span> {bookingDate} · {selectedSlot}
                  </div>
                </div>

                {checkoutError && (
                  <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                    {checkoutError}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-[#122438] mb-1.5">
                    Payment Method
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => handlePaymentMethodChange(e.target.value as PaymentMethod)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="CREDIT_CARD">Credit Card</option>
                    <option value="DEBIT_CARD">Debit Card</option>
                    <option value="UPI">UPI Instant Pay</option>
                    <option value="CLUB_WALLET">Club Membership Wallet</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#122438] mb-1.5">
                    {paymentMethod === 'UPI'
                      ? 'UPI ID'
                      : paymentMethod === 'CLUB_WALLET'
                        ? 'Club Wallet Reference'
                        : 'Card Number'}
                  </label>
                  <input
                    type="text"
                    required
                    minLength={4}
                    value={accountRef}
                    onChange={(e) => setAccountRef(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono"
                  />
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setCheckoutOpen(false)}
                    className="px-4 py-2 text-sm font-semibold text-[#0F2942] border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2 text-sm font-semibold text-white bg-[#109E59] hover:bg-[#0C844A] disabled:opacity-60 rounded-lg cursor-pointer"
                  >
                    {submitting
                      ? 'Processing...'
                      : `Pay ${formatINR(selectedCourt.price_per_hour)} & Confirm`}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
