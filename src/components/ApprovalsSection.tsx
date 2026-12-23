import React, { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  MessageSquare,
  Video,
  FileText,
  Lock,
} from 'lucide-react';
import { ApprovalItem, ApprovalStatus } from '../types';

interface ApprovalsSectionProps {
  approvals: ApprovalItem[];
  onDecision: (id: string, decision: 'approved' | 'rejected', editedDraft?: string) => void;
}

export const ApprovalsSection: React.FC<ApprovalsSectionProps> = ({
  approvals,
  onDecision,
}) => {
  const [filter, setFilter] = useState<'all' | ApprovalStatus>('pending');
  const [selectedId, setSelectedId] = useState<string>(
    approvals.find((a) => a.status === 'pending')?.id ?? approvals[0]?.id ?? ''
  );
  const [draftEdits, setDraftEdits] = useState<Record<string, string>>({});

  const filtered = approvals.filter((a) =>
    filter === 'all' ? true : a.status === filter
  );
  const selected =
    filtered.find((a) => a.id === selectedId) ?? filtered[0] ?? null;

  const currentDraft = selected
    ? draftEdits[selected.id] ?? selected.draftContent
    : '';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Human Approval Queue
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Review, edit, and approve AI-drafted WhatsApp replies, Zoom tasks, and record updates before dispatch.
          </p>
          <p className="mt-2 inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3.5 py-1.5 text-xs font-bold text-indigo-700">
            Tip: if you change the draft before approving, the AI learns from your edit (see Train AI, Review corrections).
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1 text-xs">
          {(['pending', 'approved', 'rejected', 'all'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`rounded-md px-3 py-1.5 font-medium capitalize transition cursor-pointer ${
                filter === tab
                  ? 'bg-[#008069] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab}
              {tab === 'pending' && (
                <span className="ml-1.5 font-mono text-[10px] opacity-80">
                  ({approvals.filter((a) => a.status === 'pending').length})
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left List */}
        <div className="lg:col-span-4 rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden divide-y divide-slate-100">
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No items in &ldquo;{filter}&rdquo;.
            </div>
          ) : (
            filtered.map((item) => {
              const active = selected?.id === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setSelectedId(item.id)}
                  className={`w-full p-4 text-left transition cursor-pointer ${
                    active ? 'bg-slate-50 border-l-2 border-l-slate-900' : 'hover:bg-slate-50/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600">
                      {item.source === 'Zoom Companion' && (
                        <Video className="h-3.5 w-3.5 text-blue-600" />
                      )}
                      {item.source === 'WhatsApp API' && (
                        <MessageSquare className="h-3.5 w-3.5 text-emerald-600" />
                      )}
                      {item.source === 'Finance Gateway' && (
                        <FileText className="h-3.5 w-3.5 text-amber-600" />
                      )}
                      {item.source}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-medium capitalize ${
                        item.status === 'pending'
                          ? 'bg-amber-50 text-amber-700 border border-amber-200'
                          : item.status === 'approved'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-rose-50 text-rose-700 border border-rose-200'
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>
                  <div className="mt-1.5 text-sm font-semibold text-slate-900 truncate">
                    {item.clientName}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500 truncate">
                    {item.proposedAction}
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
                    <span className="font-mono text-slate-600">{item.caseRef}</span>
                    <span>{item.timestamp}</span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Right Detail / Review Pane */}
        <div className="lg:col-span-8 rounded-xl border border-slate-200 bg-white shadow-xs p-5 flex flex-col justify-between min-h-[460px]">
          {!selected ? (
            <div className="m-auto text-sm text-slate-500">
              {approvals.length === 0 ? 'No drafts are waiting for approval.' : 'Select an item from the queue to inspect.'}
            </div>
          ) : (
            <>
              <div className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-slate-500">
                        {selected.id}
                      </span>
                      <span className="text-slate-300">·</span>
                      <span className="font-mono text-xs font-medium text-indigo-600">
                        {selected.caseRef}
                      </span>
                    </div>
                    <h2 className="mt-1 text-base font-semibold text-slate-900">
                      {selected.proposedAction}
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">{selected.summary}</p>
                  </div>
                  <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700">
                    {selected.language}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
                  <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
                    <span className="text-slate-500 block">Client</span>
                    <span className="mt-0.5 block font-medium text-slate-900">
                      {selected.clientName}
                    </span>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
                    <span className="text-slate-500 block">Assigned Approver</span>
                    <span className="mt-0.5 block font-medium text-slate-900">
                      {selected.owner}
                    </span>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
                    <span className="text-slate-500 block">Destination</span>
                    <span className="mt-0.5 block font-medium text-slate-900">
                      {selected.destination}
                    </span>
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <label className="font-medium text-slate-700">
                      AI-Drafted Payload (Editable before approval)
                    </label>
                    <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                      <Lock className="h-3 w-3" />
                      Held in Gateway until signed off
                    </span>
                  </div>
                  <textarea
                    rows={7}
                    dir={selected.language === 'AR' ? 'rtl' : 'ltr'}
                    disabled={selected.status !== 'pending'}
                    value={currentDraft}
                    onChange={(e) =>
                      setDraftEdits((prev) => ({
                        ...prev,
                        [selected.id]: e.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-800 focus:border-slate-400 focus:bg-white focus:outline-none disabled:opacity-75"
                  />
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
                {selected.status === 'pending' ? (
                  <>
                    <button
                      onClick={() => onDecision(selected.id, 'rejected')}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 cursor-pointer"
                    >
                      <XCircle className="h-4 w-4" />
                      Reject &amp; Hold
                    </button>
                    <button
                      onClick={() =>
                        onDecision(selected.id, 'approved', currentDraft)
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#008069] px-5 py-2 text-xs font-medium text-white hover:bg-[#075e54] cursor-pointer"
                    >
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                      Approve &amp; Execute
                    </button>
                  </>
                ) : (
                  <div className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
                    Status:{' '}
                    <span className="font-semibold uppercase text-slate-900">
                      {selected.status}
                    </span>{' '}
                    — Recorded in Almahy Gateway Audit Log.
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
