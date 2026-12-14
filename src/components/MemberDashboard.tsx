import { useCallback, useEffect, useState } from 'react';
import { CalendarPlus, History, LayoutDashboard, LogOut, Trophy } from 'lucide-react';
import { api } from '../lib/api';
import type { Booking, Court, MemberUser, SportType } from '../types';
import { BookingScheduler } from './BookingScheduler';
import { CourtCatalog } from './CourtCatalog';
import { CourtImage } from './CourtImage';
import { MemberBookingsHistory } from './MemberBookingsHistory';

const BADMINTON_SECTION_IMG = '/src/assets/images/badminton_court_1797267357847.jpg';
const TENNIS_SECTION_IMG = '/src/assets/images/tennis_court_1797267358413.jpg';

interface MemberDashboardProps {
  token: string;
  user: MemberUser;
  courts: Court[];
  onRefreshCourts: () => void;
  onLogout: () => void;
}

type MemberTab = 'overview' | 'courts' | 'book' | 'history';

export function MemberDashboard({
  token,
  user,
  courts,
  onRefreshCourts,
  onLogout,
}: MemberDashboardProps) {
  const [activeTab, setActiveTab] = useState<MemberTab>('overview');
  const [sportPreset, setSportPreset] = useState<'ALL' | SportType>('ALL');
  const [preselectedCourt, setPreselectedCourt] = useState<Court | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loadingBookings, setLoadingBookings] = useState(true);

  const loadMyBookings = useCallback(async () => {
    setLoadingBookings(true);
    try {
      const res = await api.getMyBookings(token);
      setBookings(res.bookings);
    } catch {
      // handled cleanly by empty/retry UI
    } finally {
      setLoadingBookings(false);
    }
  }, [token]);

  useEffect(() => {
    loadMyBookings();
  }, [loadMyBookings]);

  const today = new Date().toISOString().slice(0, 10);
  const availableCourtsCount = courts.filter((c) => c.availability_status === 'AVAILABLE').length;
  const upcomingBookings = bookings.filter(
    (b) =>
      b.booking_date >= today &&
      b.booking_status !== 'CANCELLED' &&
      b.booking_status !== 'REJECTED'
  );

  const handleBookCourtFromCatalog = (court: Court) => {
    setPreselectedCourt(court);
    setActiveTab('book');
  };

  const navItems: Array<{ id: MemberTab; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'courts', label: 'Available Courts', icon: Trophy },
    { id: 'book', label: 'Book a Court', icon: CalendarPlus },
    { id: 'history', label: 'My Bookings', icon: History },
  ];

  return (
    <div className="min-h-screen bg-[#F4F7FA] flex flex-col lg:flex-row">
      {/* Sidebar Workspace Navigation */}
      <aside className="w-full lg:w-64 bg-[#0F2942] text-white shrink-0 flex flex-col justify-between">
        <div>
          <div className="px-6 py-5 border-b border-white/10">
            <div className="font-display text-2xl font-bold tracking-tight whitespace-nowrap">
              Apex Sports Club
            </div>
            <div className="text-xs text-slate-300 mt-1 truncate">
              {user.full_name} · @{user.username}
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
                  onClick={() => {
                    if (item.id === 'courts') setSportPreset('ALL');
                    setActiveTab(item.id);
                  }}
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

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between gap-4">
          <div className="text-sm font-medium text-[#5C6E80] truncate">
            Member Workspace /{' '}
            <span className="font-semibold text-[#0F2942]">
              {navItems.find((n) => n.id === activeTab)?.label}
            </span>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('book')}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#109E59] hover:bg-[#0C844A] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Quick Book Court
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
          {activeTab === 'overview' && (
            <>
              {/* Welcome & KPI Summary */}
              <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="font-display text-3xl font-bold text-[#0F2942]">
                    Welcome back, {user.full_name}
                  </h1>
                  <p className="text-sm text-[#5C6E80] mt-1">
                    Ready for your next match? Browse available Badminton &amp; Tennis courts or
                    review your upcoming sessions.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('history')}
                  className="px-4 py-2.5 text-xs font-semibold text-[#0F2942] border border-slate-300 hover:bg-slate-50 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  View Booking History
                </button>
              </div>

              <div className="grid sm:grid-cols-3 gap-5">
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs font-semibold text-[#5C6E80]">Available Courts Now</div>
                  <div className="font-mono text-3xl font-bold text-[#109E59] mt-2 tabular-nums">
                    {availableCourtsCount}
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs font-semibold text-[#5C6E80]">Your Upcoming Bookings</div>
                  <div className="font-mono text-3xl font-bold text-[#0F2942] mt-2 tabular-nums">
                    {upcomingBookings.length}
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs font-semibold text-[#5C6E80]">Total Reservations</div>
                  <div className="font-mono text-3xl font-bold text-[#0F2942] mt-2 tabular-nums">
                    {bookings.length}
                  </div>
                </div>
              </div>

              {/* Badminton & Tennis Court Sections */}
              <div className="grid md:grid-cols-2 gap-6">
                <div className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
                  <div className="aspect-[16/9] w-full overflow-hidden">
                    <CourtImage
                      src={BADMINTON_SECTION_IMG}
                      alt="Badminton Courts Section"
                      sportType="BADMINTON"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                    <div>
                      <h2 className="font-display text-2xl font-bold text-[#0F2942]">
                        Badminton Courts Section
                      </h2>
                      <p className="text-sm text-[#5C6E80] mt-1">
                        BWF synthetic mat and sprung maple indoor arenas with anti-glare LED lighting.
                      </p>
                    </div>
                    <div>
                      <button
                        type="button"
                        onClick={() => {
                          setSportPreset('BADMINTON');
                          setActiveTab('courts');
                        }}
                        className="px-4 py-2.5 text-xs font-semibold text-white bg-[#109E59] hover:bg-[#0C844A] rounded-lg cursor-pointer"
                      >
                        Browse Badminton Courts
                      </button>
                    </div>
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
                  <div className="aspect-[16/9] w-full overflow-hidden">
                    <CourtImage
                      src={TENNIS_SECTION_IMG}
                      alt="Tennis Courts Section"
                      sportType="TENNIS"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                    <div>
                      <h2 className="font-display text-2xl font-bold text-[#0F2942]">
                        Tennis Courts Section
                      </h2>
                      <p className="text-sm text-[#5C6E80] mt-1">
                        ITF championship acrylic hard courts and tree-shaded clay-hybrid courts.
                      </p>
                    </div>
                    <div>
                      <button
                        type="button"
                        onClick={() => {
                          setSportPreset('TENNIS');
                          setActiveTab('courts');
                        }}
                        className="px-4 py-2.5 text-xs font-semibold text-white bg-[#0F2942] hover:bg-[#183A5C] rounded-lg cursor-pointer"
                      >
                        Browse Tennis Courts
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {activeTab === 'courts' && (
            <CourtCatalog
              key={sportPreset}
              courts={courts}
              initialSportFilter={sportPreset}
              onBookCourt={handleBookCourtFromCatalog}
              onCourtsChanged={onRefreshCourts}
            />
          )}

          {activeTab === 'book' && (
            <BookingScheduler
              token={token}
              user={user}
              courts={courts}
              preselectedCourt={preselectedCourt}
              onBookingCreated={() => {
                loadMyBookings();
                onRefreshCourts();
              }}
            />
          )}

          {activeTab === 'history' && (
            <MemberBookingsHistory
              token={token}
              bookings={bookings}
              loading={loadingBookings}
              onBookingsChanged={loadMyBookings}
              onNavigateBook={() => setActiveTab('book')}
            />
          )}
        </main>
      </div>
    </div>
  );
}
