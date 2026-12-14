import { useState } from 'react';
import { ArrowRight, CalendarCheck, Clock, ShieldCheck, Trophy } from 'lucide-react';
import type { Court } from '../types';
import { formatINR } from '../lib/currency';
import { CourtImage } from './CourtImage';

const HERO_IMG = '/src/assets/images/club_hero_1797267359306.jpg';

interface HomeViewProps {
  courts: Court[];
  loadingCourts: boolean;
  onNavigateAuth: (mode: 'member-login' | 'register' | 'admin-login') => void;
  onOpenReport: () => void;
}

export function HomeView({ courts, loadingCourts, onNavigateAuth, onOpenReport }: HomeViewProps) {
  const [sportFilter, setSportFilter] = useState<'ALL' | 'BADMINTON' | 'TENNIS'>('ALL');

  const visibleCourts = courts.filter(
    (c) => sportFilter === 'ALL' || c.sport_type === sportFilter
  );

  const badmintonStarting = courts
    .filter((c) => c.sport_type === 'BADMINTON')
    .reduce((min, c) => Math.min(min, c.price_per_hour), 500);
  const tennisStarting = courts
    .filter((c) => c.sport_type === 'TENNIS')
    .reduce((min, c) => Math.min(min, c.price_per_hour), 1000);

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F7FA] text-[#122438]">
      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-[#0F2942] text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="font-display text-2xl font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#109E59]"
          >
            Apex Sports Club
          </button>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-200">
            <a
              href="#courts-showcase"
              onClick={() => setSportFilter('BADMINTON')}
              className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Badminton
            </a>
            <a
              href="#courts-showcase"
              onClick={() => setSportFilter('TENNIS')}
              className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Tennis
            </a>
            <button
              type="button"
              onClick={onOpenReport}
              className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Project Report
            </button>
            <button
              type="button"
              onClick={() => onNavigateAuth('member-login')}
              className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Member Sign In
            </button>
            <button
              type="button"
              onClick={() => onNavigateAuth('admin-login')}
              className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Admin Portal
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => onNavigateAuth('register')}
              className="px-4 py-2 text-sm font-semibold text-white bg-[#109E59] hover:bg-[#0C844A] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Register Now
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Split */}
        <section className="max-w-7xl mx-auto px-6 pt-10 pb-8">
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden grid lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-6 p-8 md:p-12 flex flex-col justify-center space-y-6">
              <div className="text-xs font-semibold text-[#109E59] tracking-wide uppercase">
                Badminton Arena · Tennis Pavilion · Open Daily 06:00–22:00
              </div>
              <h1
                className="font-display font-bold text-[#0F2942] leading-[1.04] tracking-tight max-w-xl"
                style={{ fontSize: 'clamp(2.35rem, 4vw, 3.65rem)', textWrap: 'balance' }}
              >
                Reserve Championship Courts in Seconds
              </h1>
              <p className="text-base text-[#5C6E80] leading-relaxed max-w-lg">
                Check real-time hourly availability across indoor BWF-grade Badminton courts and
                outdoor ITF Tennis courts, lock your time slot without double-booking conflicts, and
                manage your upcoming club schedule from one place.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigateAuth('member-login')}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#109E59] hover:bg-[#0C844A] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Sign In &amp; Book a Court</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateAuth('register')}
                  className="px-5 py-3 text-sm font-semibold text-[#0F2942] bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Create Member Account
                </button>
              </div>
            </div>

            <div className="lg:col-span-6 relative min-h-[290px]">
              <CourtImage
                src={HERO_IMG}
                alt="Apex Sports Club indoor badminton and outdoor tennis pavilion"
                sportType="HERO"
                className="w-full h-full lg:h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0F2942]/75 via-[#0F2942]/15 to-transparent flex items-end p-6">
                <div className="text-white text-sm font-medium flex flex-wrap items-center gap-x-4 gap-y-1">
                  <span className="tabular-nums">Badminton from {formatINR(badmintonStarting)}/hr</span>
                  <span aria-hidden="true" className="text-white/60">·</span>
                  <span className="tabular-nums">Tennis from {formatINR(tennisStarting)}/hr</span>
                </div>
              </div>
            </div>
          </div>

          {/* 4-Column Capability Strip below Hero Split */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 mt-6">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center gap-2 text-[#0F2942] font-semibold text-sm mb-1.5">
                <Trophy className="w-4 h-4 text-[#109E59]" />
                <span>Pro Court Surfaces</span>
              </div>
              <p className="text-sm text-[#5C6E80]">
                BWF synthetic mats, sprung maple floors, ITF acrylic hard courts, and clay-hybrid surfaces.
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center gap-2 text-[#0F2942] font-semibold text-sm mb-1.5">
                <Clock className="w-4 h-4 text-[#109E59]" />
                <span>Live Slot Availability</span>
              </div>
              <p className="text-sm text-[#5C6E80]">
                14 daily hourly slots from 06:00 to 22:00 checked live against active reservations.
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center gap-2 text-[#0F2942] font-semibold text-sm mb-1.5">
                <CalendarCheck className="w-4 h-4 text-[#109E59]" />
                <span>Zero Double-Booking</span>
              </div>
              <p className="text-sm text-[#5C6E80]">
                Transactional slot locking prevents duplicate bookings for the same court, date, and hour.
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center gap-2 text-[#0F2942] font-semibold text-sm mb-1.5">
                <ShieldCheck className="w-4 h-4 text-[#109E59]" />
                <span>Instant Digital Receipts</span>
              </div>
              <p className="text-sm text-[#5C6E80]">
                Receive a unique Booking ID and payment confirmation immediately upon checkout.
              </p>
            </div>
          </div>
        </section>

        {/* Live Court Showcase */}
        <section id="courts-showcase" className="max-w-7xl mx-auto px-6 py-8">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="font-display text-3xl font-bold text-[#0F2942] tracking-tight">
                Club Courts &amp; Hourly Rates
              </h2>
              <p className="text-sm text-[#5C6E80] mt-1">
                Live inventory loaded from the club database. Sign in to reserve an open time slot.
              </p>
            </div>

            <div className="flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-lg">
              {(['ALL', 'BADMINTON', 'TENNIS'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setSportFilter(tab)}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    sportFilter === tab
                      ? 'bg-[#0F2942] text-white'
                      : 'text-[#5C6E80] hover:text-[#0F2942]'
                  }`}
                >
                  {tab === 'ALL' ? 'All Courts' : tab === 'BADMINTON' ? 'Badminton' : 'Tennis'}
                </button>
              ))}
            </div>
          </div>

          {loadingCourts ? (
            <div className="grid md:grid-cols-3 gap-6">
              {[1, 2, 3].map((idx) => (
                <div key={idx} className="bg-white border border-slate-200 rounded-xl h-80 animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {visibleCourts.map((court) => {
                const isAvailable = court.availability_status === 'AVAILABLE';
                return (
                  <article
                    key={court.court_id}
                    className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100">
                      <CourtImage
                        src={court.image_url}
                        alt={court.court_name}
                        sportType={court.sport_type}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-5 flex-1 flex flex-col">
                      <div className="text-xs font-medium text-[#5C6E80] flex items-center gap-2">
                        <span className="font-semibold text-[#0F2942]">
                          {court.sport_type === 'BADMINTON' ? 'Badminton' : 'Tennis'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{court.court_number}</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            isAvailable
                              ? 'text-[#109E59] font-semibold'
                              : court.availability_status === 'MAINTENANCE'
                                ? 'text-amber-600 font-semibold'
                                : 'text-red-600 font-semibold'
                          }
                        >
                          {court.availability_status}
                        </span>
                      </div>

                      <h3 className="text-lg font-bold text-[#0F2942] mt-1.5">{court.court_name}</h3>
                      <p className="text-xs text-[#5C6E80] mt-1">{court.court_type}</p>
                      {court.description && (
                        <p className="text-sm text-[#5C6E80] mt-2.5 line-clamp-2 flex-1">
                          {court.description}
                        </p>
                      )}

                      <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                        <div className="font-mono text-lg font-semibold text-[#0F2942] tabular-nums">
                          {formatINR(court.price_per_hour)}
                          <span className="text-xs font-sans font-normal text-[#5C6E80]"> / hr</span>
                        </div>
                        <button
                          type="button"
                          disabled={!isAvailable}
                          onClick={() => onNavigateAuth('member-login')}
                          className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                            isAvailable
                              ? 'bg-[#109E59] hover:bg-[#0C844A] text-white cursor-pointer'
                              : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                          }`}
                        >
                          {isAvailable ? 'Sign In to Book' : 'Unavailable'}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>

      <footer className="bg-white border-t border-slate-200 mt-10">
        <div className="max-w-7xl mx-auto px-6 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-[#5C6E80]">
          <span>Apex Sports Club · Badminton &amp; Tennis Court Reservations</span>
          <span>Demo Member: alex_morgan / Member@123</span>
        </div>
      </footer>
    </div>
  );
}
