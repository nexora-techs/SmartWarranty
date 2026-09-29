import React, { useState } from 'react';
import { useWarranty } from '../context/WarrantyContext';
import { ServiceCenterCard } from '../components/serviceCenters/ServiceCenterCard';
import { 
  MapPin, 
  Search, 
  Filter, 
  CheckCircle2, 
  Building, 
  Calendar,
  X
} from 'lucide-react';

export const ServiceCentersPage = () => {
  const { serviceCenters, showToast } = useWarranty();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedBrand, setSelectedBrand] = useState('All');
  const [bookingCenter, setBookingCenter] = useState(null);
  const [visitDate, setVisitDate] = useState('');
  const [notes, setNotes] = useState('');

  const brands = ['All', 'Apple', 'Samsung', 'LG', 'Sony', 'Dyson', 'Bosch'];

  const filteredCenters = serviceCenters.filter(c => {
    const matchesSearch = 
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.brand.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.address.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesBrand = selectedBrand === 'All' || c.brand === selectedBrand;
    return matchesSearch && matchesBrand;
  });

  const handleBookVisit = (e) => {
    e.preventDefault();
    if (!bookingCenter) return;
    showToast(`Appointment booked at ${bookingCenter.name} for ${visitDate || 'tomorrow'}! Confirmation sent.`, 'success');
    setBookingCenter(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <MapPin className="w-6 h-6 text-rose-600 dark:text-rose-400" />
          Official Service Centers Directory
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Find authorized repair hubs and schedule direct warranty service for your brand products.
        </p>
      </div>

      {/* Filter Bar */}
      <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4 shadow-sm">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400 dark:text-slate-500" />
            <input
              type="text"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder="Search center name, city, brand..."
              className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-teal-500"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto no-scrollbar">
            <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold shrink-0">Brand:</span>
            {brands.map(brand => (
              <button
                key={brand}
                onClick={() => setSelectedBrand(brand)}
                className={`px-3 py-1 text-xs font-semibold rounded-xl shrink-0 transition-all ${
                  selectedBrand === brand
                    ? 'bg-teal-600 text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-950 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {brand}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Grid of Service Centers */}
      {filteredCenters.length === 0 ? (
        <div className="py-16 text-center rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2 shadow-sm">
          <Building className="w-10 h-10 text-slate-400 dark:text-slate-600 mx-auto" />
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-300">No Service Centers Found</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">Try searching for a different brand or location.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredCenters.map(center => (
            <ServiceCenterCard
              key={center.id}
              center={center}
              onRequestBook={setBookingCenter}
            />
          ))}
        </div>
      )}

      {/* Book Visit Appointment Modal */}
      {bookingCenter && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-md">
          <div className="relative w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden p-6 space-y-4 text-slate-900 dark:text-slate-100">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">Schedule Service Visit</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">{bookingCenter.name}</p>
              </div>
              <button onClick={() => setBookingCenter(null)} className="text-slate-400 hover:text-slate-900 dark:hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleBookVisit} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-medium mb-1">Preferred Date</label>
                <input
                  type="date"
                  required
                  value={visitDate}
                  onChange={e => setVisitDate(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-medium mb-1">Reason for Visit / Issue</label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  placeholder="Describe repair or maintenance needed..."
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setBookingCenter(null)}
                  className="px-4 py-2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 font-bold text-white bg-teal-600 rounded-xl shadow-lg shadow-teal-600/20"
                >
                  Confirm Visit Booking
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
