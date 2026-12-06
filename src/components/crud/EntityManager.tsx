import React, { useMemo, useState, useEffect } from 'react';
import {
  Plus,
  Search,
  Eye,
  Pencil,
  Trash2,
  Download,
  ChevronLeft,
  ChevronRight,
  Filter,
  Database,
  X,
} from 'lucide-react';
import { DatabaseState, TableKey } from '../../types/courier';
import { useApp } from '../../context/AppContext';
import { exportToCSV, generateNextId } from '../../utils/formatters';
import { Modal, ConfirmDialog } from '../ui/Modal';

export interface SelectOption {
  value: string;
  label: string;
}

export interface ColumnDef<T> {
  key: keyof T & string;
  header: string;
  align?: 'left' | 'right' | 'center';
  mono?: boolean;
  render?: (item: T, db: DatabaseState) => React.ReactNode;
  exportValue?: (item: T) => string | number;
}

export interface FieldDef<T> {
  key: keyof T & string;
  label: string;
  type: 'text' | 'number' | 'date' | 'email' | 'textarea' | 'select';
  placeholder?: string;
  required?: boolean;
  step?: string;
  min?: number;
  max?: number;
  options?: SelectOption[] | ((db: DatabaseState) => SelectOption[]);
  defaultValue?: string | number | ((db: DatabaseState) => string | number);
  fullWidth?: boolean;
  valueType?: 'number';
}

export interface SummaryStat {
  label: string;
  value: string;
  subtext?: string;
}

export interface EntityConfig<K extends TableKey> {
  tableKey: K;
  title: string;
  singularName: string;
  description: string;
  idPrefix: string;
  idStartNumber: number;
  columns: ColumnDef<DatabaseState[K][number]>[];
  fields: FieldDef<DatabaseState[K][number]>[];
  filterConfig?: {
    label: string;
    key: keyof DatabaseState[K][number] & string;
    options?: SelectOption[] | ((db: DatabaseState) => SelectOption[]);
  };
  getSummaryStats?: (items: DatabaseState[K], db: DatabaseState) => SummaryStat[];
  renderExtraDetails?: (item: DatabaseState[K][number], db: DatabaseState) => React.ReactNode;
}

interface EntityManagerProps<K extends TableKey> {
  config: EntityConfig<K>;
  embedded?: boolean;
  onAfterCreate?: (record: DatabaseState[K][number], db: DatabaseState) => void;
  onInspectRecord?: (record: DatabaseState[K][number]) => void;
}

export function EntityManager<K extends TableKey>({
  config,
  embedded = false,
  onAfterCreate,
  onInspectRecord,
}: EntityManagerProps<K>) {
  type RecordType = DatabaseState[K][number];

  const { db, settings, addRecord, updateRecord, deleteRecord, addToast } = useApp();
  const records = db[config.tableKey] as RecordType[];

  const [search, setSearch] = useState('');
  const [filterValue, setFilterValue] = useState('ALL');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(6);

  const [formOpen, setFormOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<RecordType | null>(null);
  const [formData, setFormData] = useState<Record<string, string | number>>({});

  const [viewingRecord, setViewingRecord] = useState<RecordType | null>(null);
  const [deletingRecord, setDeletingRecord] = useState<RecordType | null>(null);

  // Reset pagination when table or filters change
  useEffect(() => {
    setPage(1);
  }, [search, filterValue, config.tableKey]);

  // Reset search/filter when navigating to a different entity page
  useEffect(() => {
    setSearch('');
    setFilterValue('ALL');
    setViewingRecord(null);
    setEditingRecord(null);
    setFormOpen(false);
  }, [config.tableKey]);

  const filterOptions = useMemo<SelectOption[]>(() => {
    if (!config.filterConfig) return [];
    if (config.filterConfig.options) {
      return typeof config.filterConfig.options === 'function'
        ? config.filterConfig.options(db)
        : config.filterConfig.options;
    }
    const uniqueVals = Array.from(
      new Set(
        records
          .map((r) => String((r as unknown as Record<string, unknown>)[config.filterConfig!.key] ?? ''))
          .filter(Boolean)
      )
    ).sort();
    return uniqueVals.map((v) => ({ value: v, label: v }));
  }, [config.filterConfig, records, db]);

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((rec) => {
      const recObj = rec as unknown as Record<string, unknown>;
      if (config.filterConfig && filterValue !== 'ALL') {
        const val = String(recObj[config.filterConfig.key] ?? '');
        if (val !== filterValue) return false;
      }
      if (!q) return true;
      return Object.values(recObj).some((v) =>
        String(v ?? '')
          .toLowerCase()
          .includes(q)
      );
    });
  }, [records, search, filterValue, config.filterConfig]);

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedRecords = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredRecords.slice(start, start + pageSize);
  }, [filteredRecords, safePage, pageSize]);

  const summaryStats = useMemo(() => {
    if (!config.getSummaryStats) return [];
    return config.getSummaryStats(db[config.tableKey], db);
  }, [config, db]);

  const openAddModal = () => {
    const nextId = generateNextId(
      records.map((r) => r.id),
      config.idPrefix,
      config.idStartNumber
    );
    const initial: Record<string, string | number> = { id: nextId };
    for (const field of config.fields) {
      if (field.defaultValue !== undefined) {
        initial[field.key] =
          typeof field.defaultValue === 'function'
            ? field.defaultValue(db)
            : field.defaultValue;
      } else if (field.type === 'select') {
        const opts =
          typeof field.options === 'function' ? field.options(db) : field.options || [];
        initial[field.key] = opts[0]?.value ?? '';
      } else if (field.type === 'number') {
        initial[field.key] = field.min ?? 0;
      } else if (field.type === 'date') {
        initial[field.key] = '2026-12-05';
      } else {
        initial[field.key] = '';
      }
    }
    setEditingRecord(null);
    setFormData(initial);
    setFormOpen(true);
  };

  const openEditModal = (record: RecordType) => {
    const initial: Record<string, string | number> = { id: record.id };
    const recObj = record as unknown as Record<string, unknown>;
    for (const field of config.fields) {
      const val = recObj[field.key];
      initial[field.key] =
        typeof val === 'number' || typeof val === 'string' ? val : String(val ?? '');
    }
    setEditingRecord(record);
    setFormData(initial);
    setFormOpen(true);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const constructed: Record<string, unknown> = {
      id: editingRecord ? editingRecord.id : String(formData.id),
    };

    for (const field of config.fields) {
      const raw = formData[field.key];
      if (field.type === 'number' || field.valueType === 'number') {
        constructed[field.key] = Number(raw);
      } else {
        constructed[field.key] = String(raw ?? '').trim();
      }
    }

    if (editingRecord) {
      updateRecord(
        config.tableKey,
        editingRecord.id,
        constructed as unknown as RecordType,
        `Updated ${config.singularName} ${editingRecord.id}`
      );
    } else {
      const created = constructed as unknown as RecordType;
      addRecord(
        config.tableKey,
        created,
        `Added ${config.singularName} ${String(constructed.id)}`
      );
      onAfterCreate?.(created, db);
    }

    setFormOpen(false);
    setEditingRecord(null);
  };

  const handleExportCSV = () => {
    const headers = config.columns.map((c) => c.header);
    const rows = filteredRecords.map((item) => {
      const itemObj = item as unknown as Record<string, unknown>;
      return config.columns.map((col) =>
        col.exportValue ? col.exportValue(item) : String(itemObj[col.key] ?? '')
      );
    });
    exportToCSV(`swiftship-${config.tableKey}.csv`, headers, rows);
    addToast('CSV Downloaded', `Exported ${filteredRecords.length} ${config.title.toLowerCase()} records.`, 'success');
  };

  const rowPadY = settings.density === 'compact' ? 'py-2.5' : 'py-3.5';

  return (
    <div className="space-y-5">
      {/* Page Header */}
      {!embedded && (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#101B35] dark:text-white">
              {config.title}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              {config.description}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleExportCSV}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="h-4 w-4 text-slate-500" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1C1917] dark:bg-[#C96B2B] px-4 py-2 text-sm font-semibold text-white hover:bg-stone-800 transition-colors shadow-xs whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              Add {config.singularName}
            </button>
          </div>
        </div>
      )}

      {/* Optional Summary Metrics Strip */}
      {!embedded && summaryStats.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {summaryStats.map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 px-5 py-4"
            >
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {stat.label}
              </p>
              <p className="mt-1.5 font-display text-xl font-bold text-[#101B35] dark:text-white tabular-nums">
                {stat.value}
              </p>
              {stat.subtext && (
                <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
                  {stat.subtext}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Main Data Table Card */}
      <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-[0_1px_2px_rgba(16,27,53,0.03)]">
        {/* Toolbar: Search, Filter, Embedded Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 sm:px-5 py-4 border-b border-slate-200/80 dark:border-slate-800">
          <div className="flex flex-1 flex-col sm:flex-row items-stretch sm:items-center gap-3">
            {/* Search Input */}
            <div className="relative flex-1 max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={`Search ${config.title.toLowerCase()}...`}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F5F7FB] dark:bg-slate-800/70 pl-9 pr-8 py-2 text-sm text-[#101B35] dark:text-slate-100 placeholder:text-slate-400 focus:border-[#3563E9] focus:bg-white dark:focus:bg-slate-800 focus:outline-none transition-colors"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Filter Dropdown */}
            {config.filterConfig && (
              <div className="relative flex items-center gap-2">
                <Filter className="h-4 w-4 text-slate-400 shrink-0 hidden sm:block" />
                <select
                  aria-label={config.filterConfig.label}
                  value={filterValue}
                  onChange={(e) => setFilterValue(e.target.value)}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-[#101B35] dark:text-slate-100 focus:border-[#3563E9] focus:outline-none"
                >
                  <option value="ALL">All {config.filterConfig.label}</option>
                  {filterOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {(search || filterValue !== 'ALL') && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setFilterValue('ALL');
                }}
                className="text-xs font-medium text-[#3563E9] hover:text-[#2952CC] whitespace-nowrap self-start sm:self-center"
              >
                Reset filters
              </button>
            )}
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-3 text-xs text-slate-500 dark:text-slate-400">
            <span className="tabular-nums whitespace-nowrap">
              {filteredRecords.length} {filteredRecords.length === 1 ? 'record' : 'records'}
            </span>
            {embedded && (
              <button
                type="button"
                onClick={openAddModal}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#3563E9] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#2952CC] transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                Add {config.singularName}
              </button>
            )}
          </div>
        </div>

        {/* Table Content or Empty State */}
        {filteredRecords.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#F5F7FB] dark:bg-slate-800 text-slate-400">
              <Database className="h-6 w-6" />
            </div>
            <h3 className="mt-4 font-display text-base font-bold text-[#101B35] dark:text-white">
              No matching {config.title.toLowerCase()} found
            </h3>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              {search || filterValue !== 'ALL'
                ? 'Try clearing your search terms or selecting a different filter option.'
                : `Start by adding your first ${config.singularName.toLowerCase()} record to the database.`}
            </p>
            <div className="mt-5 flex items-center justify-center gap-3">
              {(search || filterValue !== 'ALL') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setFilterValue('ALL');
                  }}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Clear Filters
                </button>
              )}
              <button
                type="button"
                onClick={openAddModal}
                className="inline-flex items-center gap-2 rounded-lg bg-[#3563E9] px-4 py-2 text-sm font-semibold text-white hover:bg-[#2952CC]"
              >
                <Plus className="h-4 w-4" />
                Add {config.singularName}
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200/80 dark:border-slate-800 bg-[#F5F7FB]/85 dark:bg-slate-800/50 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {config.columns.map((col) => (
                      <th
                        key={col.key}
                        className={`py-3 px-4 first:pl-5 whitespace-nowrap ${
                          col.align === 'right'
                            ? 'text-right'
                            : col.align === 'center'
                              ? 'text-center'
                              : 'text-left'
                        }`}
                      >
                        {col.header}
                      </th>
                    ))}
                    <th className="py-3 px-5 text-right whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
                  {paginatedRecords.map((item) => (
                    <tr
                      key={item.id}
                      className="hover:bg-[#F5F7FB]/70 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      {config.columns.map((col) => {
                        const rawVal = (item as unknown as Record<string, unknown>)[col.key];
                        return (
                          <td
                            key={col.key}
                            className={`${rowPadY} px-4 first:pl-5 text-slate-700 dark:text-slate-200 ${
                              col.align === 'right'
                                ? 'text-right'
                                : col.align === 'center'
                                  ? 'text-center'
                                  : 'text-left'
                            } ${col.mono ? 'font-mono text-xs tabular-nums' : ''}`}
                          >
                            {col.render ? col.render(item, db) : String(rawVal ?? '—')}
                          </td>
                        );
                      })}
                      <td className={`${rowPadY} px-5 text-right whitespace-nowrap`}>
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              onInspectRecord ? onInspectRecord(item) : setViewingRecord(item)
                            }
                            className="p-1.5 rounded-md text-slate-500 hover:text-[#C96B2B] hover:bg-[#FFF7ED] dark:hover:bg-orange-950/40 transition-colors"
                            title="View details"
                            aria-label={`View ${item.id}`}
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(item)}
                            className="p-1.5 rounded-md text-slate-500 hover:text-[#101B35] dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                            title="Edit record"
                            aria-label={`Edit ${item.id}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingRecord(item)}
                            className="p-1.5 rounded-md text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                            title="Delete record"
                            aria-label={`Delete ${item.id}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination Footer */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 border-t border-slate-200/80 dark:border-slate-800 bg-[#F5F7FB]/40 dark:bg-slate-900 text-xs text-slate-500 dark:text-slate-400">
              <div className="flex items-center gap-3">
                <span className="tabular-nums">
                  Showing {(safePage - 1) * pageSize + 1}–
                  {Math.min(safePage * pageSize, filteredRecords.length)} of{' '}
                  {filteredRecords.length}
                </span>
                <select
                  aria-label="Rows per page"
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setPage(1);
                  }}
                  className="rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1 text-xs text-[#101B35] dark:text-slate-100 focus:outline-none"
                >
                  <option value={6}>6 / page</option>
                  <option value={10}>10 / page</option>
                  <option value={20}>20 / page</option>
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 disabled:pointer-events-none transition-colors"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Prev
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => setPage(pageNum)}
                    className={`h-7 min-w-[28px] rounded-md px-2 font-mono font-medium transition-colors tabular-nums ${
                      pageNum === safePage
                        ? 'bg-[#1C1917] dark:bg-[#C96B2B] text-white'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                    }`}
                  >
                    {pageNum}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 disabled:pointer-events-none transition-colors"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Add / Edit Modal Form */}
      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={
          editingRecord
            ? `Edit ${config.singularName} (${editingRecord.id})`
            : `Add New ${config.singularName}`
        }
        subtitle={
          editingRecord
            ? 'Modify the record fields below and save changes to local storage.'
            : `Auto-assigned ID: ${String(formData.id || '')}`
        }
        size="lg"
      >
        <form onSubmit={handleFormSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Primary Key ID Display */}
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                {config.singularName} ID (Primary Key)
              </label>
              <input
                type="text"
                readOnly
                value={String(formData.id || '')}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F5F7FB] dark:bg-slate-800/50 px-3 py-2 font-mono text-sm font-semibold text-slate-600 dark:text-slate-300 cursor-not-allowed"
              />
            </div>

            {config.fields.map((field) => {
              const opts =
                field.type === 'select'
                  ? typeof field.options === 'function'
                    ? field.options(db)
                    : field.options || []
                  : [];

              return (
                <div
                  key={field.key}
                  className={field.fullWidth || field.type === 'textarea' ? 'sm:col-span-2' : ''}
                >
                  <label
                    htmlFor={`field-${field.key}`}
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    {field.label}
                    {field.required !== false && <span className="text-rose-500 ml-0.5">*</span>}
                  </label>

                  {field.type === 'select' ? (
                    <select
                      id={`field-${field.key}`}
                      required={field.required !== false}
                      value={String(formData[field.key] ?? '')}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, [field.key]: e.target.value }))
                      }
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-[#101B35] dark:text-slate-100 focus:border-[#3563E9] focus:outline-none"
                    >
                      {opts.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  ) : field.type === 'textarea' ? (
                    <textarea
                      id={`field-${field.key}`}
                      required={field.required !== false}
                      rows={3}
                      value={String(formData[field.key] ?? '')}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, [field.key]: e.target.value }))
                      }
                      placeholder={field.placeholder}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-[#101B35] dark:text-slate-100 focus:border-[#3563E9] focus:outline-none"
                    />
                  ) : (
                    <input
                      id={`field-${field.key}`}
                      type={field.type}
                      required={field.required !== false}
                      step={field.step}
                      min={field.min}
                      max={field.max}
                      value={formData[field.key] ?? ''}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          [field.key]:
                            field.type === 'number' ? e.target.value : e.target.value,
                        }))
                      }
                      placeholder={field.placeholder}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-[#101B35] dark:text-slate-100 focus:border-[#3563E9] focus:outline-none tabular-nums"
                    />
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-semibold rounded-lg bg-[#1C1917] dark:bg-[#C96B2B] text-white hover:bg-stone-800"
            >
              {editingRecord ? 'Save Changes' : `Create ${config.singularName}`}
            </button>
          </div>
        </form>
      </Modal>

      {/* View Details Modal */}
      <Modal
        isOpen={Boolean(viewingRecord)}
        onClose={() => setViewingRecord(null)}
        title={viewingRecord ? `${config.singularName} Details — ${viewingRecord.id}` : ''}
        subtitle={`Database Table: ${config.title}`}
        size="md"
      >
        {viewingRecord && (
          <div className="space-y-5">
            <dl className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200/80 dark:border-slate-800 rounded-lg overflow-hidden">
              {config.columns.map((col) => {
                const rawVal = (viewingRecord as unknown as Record<string, unknown>)[col.key];
                return (
                  <div
                    key={col.key}
                    className="grid grid-cols-3 gap-4 px-4 py-3 bg-white dark:bg-slate-900 text-sm"
                  >
                    <dt className="font-medium text-slate-500 dark:text-slate-400">
                      {col.header}
                    </dt>
                    <dd className="col-span-2 text-[#101B35] dark:text-slate-100 font-medium break-words">
                      {col.render ? col.render(viewingRecord, db) : String(rawVal ?? '—')}
                    </dd>
                  </div>
                );
              })}
            </dl>

            {config.renderExtraDetails && config.renderExtraDetails(viewingRecord, db)}

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  const rec = viewingRecord;
                  setViewingRecord(null);
                  openEditModal(rec);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Pencil className="h-4 w-4" />
                Edit Record
              </button>
              <button
                type="button"
                onClick={() => setViewingRecord(null)}
                className="rounded-lg bg-[#101B35] dark:bg-[#3563E9] px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Confirmation Popup */}
      <ConfirmDialog
        isOpen={Boolean(deletingRecord)}
        onClose={() => setDeletingRecord(null)}
        onConfirm={() => {
          if (deletingRecord) {
            deleteRecord(
              config.tableKey,
              deletingRecord.id,
              `Deleted ${config.singularName} ${deletingRecord.id}`
            );
          }
        }}
        title={`Delete ${config.singularName}?`}
        message={`Are you sure you want to permanently remove ${deletingRecord?.id} from the ${config.title} table? This action updates localStorage immediately.`}
        confirmLabel="Confirm Delete"
        destructive
      />
    </div>
  );
}
