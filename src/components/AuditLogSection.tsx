import React, { useState } from 'react';
import { Search } from 'lucide-react';
import { AuditEntry } from '../types';

interface AuditLogSectionProps {
  logs: AuditEntry[];
}

export const AuditLogSection: React.FC<AuditLogSectionProps> = ({ logs }) => {
  const [query, setQuery] = useState('');
  const [outcomeFilter, setOutcomeFilter] = useState<string>('ALL');

  const filtered = logs.filter((entry) => {
    const matchesOutcome =
      outcomeFilter === 'ALL' || entry.outcome === outcomeFilter;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      entry.actor.toLowerCase().includes(q) ||
      entry.caseRef.toLowerCase().includes(q) ||
      entry.action.toLowerCase().includes(q) ||
      entry.target.toLowerCase().includes(q);
    return matchesOutcome && matchesQuery;
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">
          Gateway Audit Log
        </h1>
        <p className="mt-0.5 text-sm text-slate-500">
          Immutable log of identity checks, blocked unauthorized lookups, AI drafts, and human approvals.
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search case ref, actor, or action..."
            className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 shadow-xs focus:border-slate-400 focus:outline-none"
          />
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1 text-xs">
          {['ALL', 'Approved', 'Verified', 'Logged', 'Blocked'].map((status) => (
            <button
              key={status}
              onClick={() => setOutcomeFilter(status)}
              className={`rounded-md px-2.5 py-1 font-medium transition cursor-pointer ${
                outcomeFilter === status
                  ? 'bg-[#008069] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 font-medium text-slate-500">
              <tr>
                <th className="px-4 py-3">Time</th>
                <th className="px-4 py-3">Event ID</th>
                <th className="px-4 py-3">Actor / Source</th>
                <th className="px-4 py-3">Case Ref</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Outcome</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-mono text-slate-500 whitespace-nowrap">
                    {row.time}
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-700 whitespace-nowrap">
                    {row.id}
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">
                    {row.actor}
                  </td>
                  <td className="px-4 py-3 font-mono text-indigo-700 whitespace-nowrap">
                    {row.caseRef}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{row.action}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                        row.outcome === 'Approved'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : row.outcome === 'Blocked'
                          ? 'bg-rose-50 text-rose-700 border border-rose-200'
                          : row.outcome === 'Verified'
                          ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                          : 'bg-slate-100 text-slate-600 border border-slate-200'
                      }`}
                    >
                      {row.outcome}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
