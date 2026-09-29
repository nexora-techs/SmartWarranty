import React, { useState } from 'react';
import { useWarranty } from '../context/WarrantyContext';
import { WarrantyCard } from '../components/warranties/WarrantyCard';
import { WarrantyTableRow } from '../components/warranties/WarrantyTableRow';
import { WarrantyDetailModal } from '../components/warranties/WarrantyDetailModal';
import { AddEditWarrantyModal } from '../components/warranties/AddEditWarrantyModal';
import { motion } from 'framer-motion';
import { 
  Search, 
  Filter, 
  LayoutGrid, 
  List, 
  Plus, 
  ShieldCheck, 
  Inbox
} from 'lucide-react';

export const WarrantiesPage = () => {
  const { 
    filteredWarranties, 
    categories, 
    searchTerm, 
    setSearchTerm,
    selectedCategory,
    setSelectedCategory,
    selectedStatus,
    setSelectedStatus
  } = useWarranty();

  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'table'
  const [selectedWarranty, setSelectedWarranty] = useState(null);
  const [editingWarranty, setEditingWarranty] = useState(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  return (
    <div className="space-y-6">
      {/* Header & Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-teal-600 dark:text-teal-400" />
            Warranty Catalog & Vault
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Manage your registered products, purchase invoices, and warranty expiry timelines.
          </p>
        </div>

        <motion.button
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setIsAddModalOpen(true)}
          className="btn-shine inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-white bg-teal-600 hover:bg-teal-500 rounded-xl shadow-lg shadow-teal-600/25 transition-all self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Warranty</span>
        </motion.button>
      </div>

      {/* Filter & Controls Toolbar */}
      <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4 shadow-sm">
        
        {/* Top Row: Search & View Switcher */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400 dark:text-slate-500" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by product, brand, serial..."
              className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-teal-500"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end overflow-x-auto no-scrollbar">
            {/* Status Filter Buttons */}
            <div className="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shrink-0">
              {['All', 'Active', 'Expiring Soon', 'Expired'].map(status => (
                <button
                  key={status}
                  onClick={() => setSelectedStatus(status)}
                  className={`px-2.5 sm:px-3 py-1 text-[11px] sm:text-xs font-semibold rounded-lg transition-all ${
                    selectedStatus === status
                      ? 'bg-teal-600 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>

            {/* Grid vs Table View Switcher */}
            <div className="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shrink-0">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-lg transition-colors ${
                  viewMode === 'grid' ? 'bg-white dark:bg-slate-800 text-teal-600 dark:text-teal-400 shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
                title="Grid View"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('table')}
                className={`p-1.5 rounded-lg transition-colors ${
                  viewMode === 'table' ? 'bg-white dark:bg-slate-800 text-teal-600 dark:text-teal-400 shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
                title="Table View"
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Category Pills Row */}
        <div className="flex items-center gap-2 overflow-x-auto pt-2 border-t border-slate-100 dark:border-slate-800/60 no-scrollbar">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5 pr-2 shrink-0">
            <Filter className="w-3.5 h-3.5" />
            Category:
          </span>
          {categories.map(cat => (
            <motion.button
              whileTap={{ scale: 0.95 }}
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1 text-xs font-medium rounded-full shrink-0 transition-all ${
                selectedCategory === cat
                  ? 'bg-teal-500/10 dark:bg-teal-500/20 text-teal-600 dark:text-teal-300 border border-teal-500/30 font-semibold'
                  : 'bg-slate-100 dark:bg-slate-950 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {cat}
            </motion.button>
          ))}
        </div>
      </div>

      {/* Warranties Display (Grid / Table) */}
      {filteredWarranties.length === 0 ? (
        <div className="py-16 text-center rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3 shadow-sm">
          <Inbox className="w-12 h-12 text-slate-400 dark:text-slate-600 mx-auto animate-bounce" />
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-300">No Warranties Found</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            No warranty items match your search term or category filters. Try resetting filters or adding a new warranty.
          </p>
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-teal-600 rounded-xl hover:bg-teal-500 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Product</span>
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredWarranties.map(warranty => (
            <WarrantyCard
              key={warranty.id}
              warranty={warranty}
              onViewDetail={setSelectedWarranty}
              onEdit={setEditingWarranty}
            />
          ))}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <table className="w-full text-left border-collapse min-w-[640px]">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-950/60">
                <th className="py-3 px-4">Product Name & S/N</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Purchase Date</th>
                <th className="py-3 px-4">Expiry Date</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Price</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredWarranties.map(warranty => (
                <WarrantyTableRow
                  key={warranty.id}
                  warranty={warranty}
                  onViewDetail={setSelectedWarranty}
                  onEdit={setEditingWarranty}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modals */}
      {selectedWarranty && (
        <WarrantyDetailModal
          warranty={selectedWarranty}
          isOpen={!!selectedWarranty}
          onClose={() => setSelectedWarranty(null)}
          onEdit={setEditingWarranty}
        />
      )}

      {editingWarranty && (
        <AddEditWarrantyModal
          initialData={editingWarranty}
          isOpen={!!editingWarranty}
          onClose={() => setEditingWarranty(null)}
        />
      )}

      {isAddModalOpen && (
        <AddEditWarrantyModal
          isOpen={isAddModalOpen}
          onClose={() => setIsAddModalOpen(false)}
        />
      )}
    </div>
  );
};
