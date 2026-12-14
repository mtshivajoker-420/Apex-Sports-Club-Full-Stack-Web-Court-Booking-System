import React, { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { api } from '../lib/api';
import { formatINR } from '../lib/currency';
import type { Court, CourtStatus, SportType } from '../types';
import { CourtImage } from './CourtImage';

interface CourtCatalogProps {
  courts: Court[];
  adminMode?: boolean;
  adminToken?: string;
  initialSportFilter?: 'ALL' | SportType;
  onBookCourt?: (court: Court) => void;
  onCourtsChanged?: () => void;
}

export function CourtCatalog({
  courts,
  adminMode = false,
  adminToken,
  initialSportFilter = 'ALL',
  onBookCourt,
  onCourtsChanged,
}: CourtCatalogProps) {
  const [sportFilter, setSportFilter] = useState<'ALL' | SportType>(initialSportFilter);
  const [statusFilter, setStatusFilter] = useState<'ALL' | CourtStatus>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCourt, setEditingCourt] = useState<Court | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [courtNumber, setCourtNumber] = useState('');
  const [courtName, setCourtName] = useState('');
  const [sportType, setSportType] = useState<SportType>('BADMINTON');
  const [courtType, setCourtType] = useState('');
  const [pricePerHour, setPricePerHour] = useState('550');
  const [availabilityStatus, setAvailabilityStatus] = useState<CourtStatus>('AVAILABLE');
  const [description, setDescription] = useState('');

  const filtered = courts.filter((c) => {
    if (sportFilter !== 'ALL' && c.sport_type !== sportFilter) return false;
    if (statusFilter !== 'ALL' && c.availability_status !== statusFilter) return false;
    return true;
  });

  const openModal = (court: Court | null) => {
    setError(null);
    setEditingCourt(court);
    if (court) {
      setCourtNumber(court.court_number);
      setCourtName(court.court_name);
      setSportType(court.sport_type);
      setCourtType(court.court_type);
      setPricePerHour(String(court.price_per_hour));
      setAvailabilityStatus(court.availability_status);
      setDescription(court.description || '');
    } else {
      setCourtNumber('');
      setCourtName('');
      setSportType('BADMINTON');
      setCourtType('Indoor Synthetic Mat');
      setPricePerHour('550');
      setAvailabilityStatus('AVAILABLE');
      setDescription('');
    }
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    setError(null);
    setSaving(true);
    try {
      const payload = {
        courtNumber,
        courtName,
        sportType,
        courtType,
        pricePerHour: Number(pricePerHour),
        availabilityStatus,
        description,
      };
      if (editingCourt) {
        await api.updateCourt(adminToken, editingCourt.court_id, payload);
      } else {
        await api.addCourt(adminToken, payload);
      }
      setModalOpen(false);
      onCourtsChanged?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save court.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (court: Court) => {
    if (!adminToken) return;
    setError(null);
    try {
      await api.deleteCourt(adminToken, court.court_id);
      onCourtsChanged?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete court.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Filter & Action Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(['ALL', 'BADMINTON', 'TENNIS'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSportFilter(s)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  sportFilter === s
                    ? 'bg-white text-[#0F2942] shadow-xs'
                    : 'text-[#5C6E80] hover:text-[#0F2942]'
                }`}
              >
                {s === 'ALL' ? 'All Sports' : s === 'BADMINTON' ? 'Badminton' : 'Tennis'}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter by availability status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'ALL' | CourtStatus)}
            className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg text-[#122438]"
          >
            <option value="ALL">All Statuses</option>
            <option value="AVAILABLE">Available Only</option>
            <option value="MAINTENANCE">Maintenance</option>
            <option value="UNAVAILABLE">Unavailable</option>
          </select>
        </div>

        {adminMode && (
          <button
            type="button"
            onClick={() => openModal(null)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#109E59] hover:bg-[#0C844A] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Court</span>
          </button>
        )}
      </div>

      {error && !modalOpen && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <p className="text-sm font-medium text-[#5C6E80]">No courts match your selected filters.</p>
          <button
            type="button"
            onClick={() => {
              setSportFilter('ALL');
              setStatusFilter('ALL');
            }}
            className="px-4 py-2 text-xs font-semibold text-[#0F2942] border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((court) => {
            const available = court.availability_status === 'AVAILABLE';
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
                  <div className="text-xs text-[#5C6E80] flex items-center gap-2">
                    <span className="font-semibold text-[#0F2942]">
                      {court.sport_type === 'BADMINTON' ? 'Badminton' : 'Tennis'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{court.court_number}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        available
                          ? 'text-[#109E59] font-semibold'
                          : court.availability_status === 'MAINTENANCE'
                            ? 'text-amber-600 font-semibold'
                            : 'text-red-600 font-semibold'
                      }
                    >
                      {court.availability_status}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-[#0F2942] mt-1">{court.court_name}</h3>
                  <p className="text-xs text-[#5C6E80] mt-1">{court.court_type}</p>
                  {court.description && (
                    <p className="text-sm text-[#5C6E80] mt-2 flex-1">{court.description}</p>
                  )}

                  <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center justify-between gap-3">
                    <div className="font-mono text-base font-semibold text-[#0F2942] tabular-nums">
                      {formatINR(court.price_per_hour)}
                      <span className="text-xs font-sans font-normal text-[#5C6E80]"> / hr</span>
                    </div>

                    {adminMode ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openModal(court)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#0F2942] border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(court)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-red-700 border border-red-200 hover:bg-red-50 rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={!available}
                        onClick={() => onBookCourt?.(court)}
                        className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                          available
                            ? 'bg-[#109E59] hover:bg-[#0C844A] text-white cursor-pointer'
                            : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        {available ? 'Book Court' : 'Unavailable'}
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Admin Add / Edit Court Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-[#0F2942]/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg p-6 space-y-4">
            <h3 className="font-display text-2xl font-bold text-[#0F2942]">
              {editingCourt ? 'Update Court Details' : 'Add New Court'}
            </h3>

            {error && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#122438] mb-1">Court Number</label>
                  <input
                    type="text"
                    required
                    value={courtNumber}
                    onChange={(e) => setCourtNumber(e.target.value)}
                    placeholder="B-04"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#122438] mb-1">Sport Type</label>
                  <select
                    value={sportType}
                    onChange={(e) => setSportType(e.target.value as SportType)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="BADMINTON">Badminton</option>
                    <option value="TENNIS">Tennis</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#122438] mb-1">Court Name</label>
                <input
                  type="text"
                  required
                  value={courtName}
                  onChange={(e) => setCourtName(e.target.value)}
                  placeholder="Emerald Championship Court 4"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#122438] mb-1">Surface / Court Type</label>
                <input
                  type="text"
                  required
                  value={courtType}
                  onChange={(e) => setCourtType(e.target.value)}
                  placeholder="Indoor Synthetic Mat (BWF Pro)"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#122438] mb-1">Price Per Hour (₹)</label>
                  <input
                    type="number"
                    required
                    min="100"
                    max="25000"
                    step="any"
                    value={pricePerHour}
                    onChange={(e) => setPricePerHour(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#122438] mb-1">Availability Status</label>
                  <select
                    value={availabilityStatus}
                    onChange={(e) => setAvailabilityStatus(e.target.value as CourtStatus)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="AVAILABLE">AVAILABLE</option>
                    <option value="MAINTENANCE">MAINTENANCE</option>
                    <option value="UNAVAILABLE">UNAVAILABLE</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#122438] mb-1">Description</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-semibold text-[#0F2942] border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-sm font-semibold text-white bg-[#109E59] hover:bg-[#0C844A] rounded-lg cursor-pointer"
                >
                  {saving ? 'Saving...' : editingCourt ? 'Save Changes' : 'Create Court'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
