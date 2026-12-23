import React, { useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Check,
  RefreshCw,
  Eye,
  EyeOff,
  ShieldCheck,
  Save,
} from 'lucide-react';
import { IntegrationConfig } from '../types';

interface IntegrationsSectionProps {
  integrations: IntegrationConfig[];
  selectedId: IntegrationConfig['id'];
  onSelect: (id: IntegrationConfig['id']) => void;
  onUpdateField: (id: IntegrationConfig['id'], fieldKey: string, value: string) => void;
  onToggleHumanGate: (id: IntegrationConfig['id']) => void;
  onTestConnection: (id: IntegrationConfig['id']) => void;
}

export const IntegrationsSection: React.FC<IntegrationsSectionProps> = ({
  integrations,
  selectedId,
  onSelect,
  onUpdateField,
  onToggleHumanGate,
  onTestConnection,
}) => {
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [testing, setTesting] = useState<boolean>(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [testLog, setTestLog] = useState<Record<string, string>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const active = integrations.find((i) => i.id === selectedId) ?? integrations[0];

  const handleCopy = (key: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const handleTest = () => {
    setTesting(true);
    setTimeout(() => {
      setTesting(false);
      onTestConnection(active.id);
      setTestLog((prev) => ({
        ...prev,
        [active.id]: `HTTP 200 OK · ${active.latencyMs}ms · Handshake verified at ${new Date().toLocaleTimeString()}`,
      }));
    }, 600);
  };

  const handleSave = () => {
    setSavedNotice(`Saved ${active.name} configuration.`);
    setTimeout(() => setSavedNotice(null), 2000);
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">
          Platform Connections &amp; Setup
        </h1>
        <p className="mt-0.5 text-sm text-slate-500">
          Configure API credentials, webhooks, and security policies for Relevance AI, WhatsApp Business API, Zoom AI Companion, Google Sheets, and Google Drive.
        </p>
      </div>

      <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
        The values shown here are example placeholders. Replace them with your real credentials from each platform. &ldquo;Test Connection&rdquo; is a demo and does not contact the real service yet.
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Connector Selector */}
        <div className="lg:col-span-3 space-y-2">
          {integrations.map((cfg) => {
            const isSelected = cfg.id === active.id;
            return (
              <button
                key={cfg.id}
                onClick={() => onSelect(cfg.id)}
                className={`w-full rounded-xl border p-3.5 text-left transition cursor-pointer ${
                  isSelected
                    ? 'border-slate-900 bg-white shadow-xs'
                    : 'border-slate-200 bg-white/70 hover:bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900">
                    {cfg.name}
                  </span>
                  <span
                    className={`h-2 w-2 rounded-full ${
                      cfg.status === 'connected'
                        ? 'bg-emerald-500'
                        : cfg.status === 'sandbox'
                        ? 'bg-amber-500'
                        : 'bg-slate-400'
                    }`}
                  />
                </div>
                <div className="mt-0.5 text-xs text-slate-500">{cfg.category}</div>
              </button>
            );
          })}
        </div>

        {/* Right Configuration Form */}
        <div className="lg:col-span-9 space-y-5">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
              <div>
                <div className="flex items-center gap-2.5">
                  <h2 className="text-base font-semibold text-slate-900">
                    {active.name}
                  </h2>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                      active.status === 'connected'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-amber-50 text-amber-700 border border-amber-200'
                    }`}
                  >
                    {active.status === 'connected' ? 'Connected' : 'Pilot Sandbox'}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">{active.description}</p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleTest}
                  disabled={testing}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${testing ? 'animate-spin' : ''}`} />
                  {testing ? 'Testing...' : 'Test Connection'}
                </button>
                <button
                  onClick={handleSave}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#008069] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#075e54] cursor-pointer"
                >
                  <Save className="h-3.5 w-3.5" />
                  Save Changes
                </button>
              </div>
            </div>

            {savedNotice && (
              <div className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-800">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                {savedNotice}
              </div>
            )}

            {testLog[active.id] && (
              <div className="mt-4 flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 font-mono text-xs text-emerald-700">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                {testLog[active.id]}
              </div>
            )}

            {/* Credential Fields */}
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {active.fields.map((field) => {
                const isRevealed = !!revealed[`${active.id}.${field.key}`];
                return (
                  <div key={field.key} className="space-y-1.5">
                    <label className="block text-xs font-medium text-slate-700">
                      {field.label}
                    </label>
                    <div className="relative">
                      <input
                        type={field.secret && !isRevealed ? 'password' : 'text'}
                        value={field.value}
                        placeholder={field.placeholder}
                        onChange={(e) =>
                          onUpdateField(active.id, field.key, e.target.value)
                        }
                        className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 pr-9 font-mono text-xs text-slate-900 focus:border-slate-400 focus:bg-white focus:outline-none"
                      />
                      {field.secret && (
                        <button
                          type="button"
                          onClick={() =>
                            setRevealed((prev) => ({
                              ...prev,
                              [`${active.id}.${field.key}`]: !isRevealed,
                            }))
                          }
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                        >
                          {isRevealed ? (
                            <EyeOff className="h-3.5 w-3.5" />
                          ) : (
                            <Eye className="h-3.5 w-3.5" />
                          )}
                        </button>
                      )}
                    </div>
                    {field.help && (
                      <p className="text-[11px] text-slate-500">{field.help}</p>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Webhook Endpoint */}
            <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-600">
                  Almahy Gateway Webhook Endpoint
                </span>
                <button
                  onClick={() => handleCopy('webhook', active.webhookEndpoint)}
                  className="inline-flex items-center gap-1 text-indigo-600 hover:text-indigo-700 font-medium cursor-pointer"
                >
                  {copiedKey === 'webhook' ? (
                    <>
                      <Check className="h-3.5 w-3.5" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" /> Copy URL
                    </>
                  )}
                </button>
              </div>
              <div className="mt-1 font-mono text-xs text-slate-900 break-all">
                {active.webhookEndpoint}
              </div>
            </div>

            {/* Human Approval Toggle */}
            <div className="mt-5 flex items-center justify-between gap-4 rounded-lg border border-slate-200 p-4">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-slate-700" />
                <div>
                  <div className="text-xs font-semibold text-slate-900">
                    Require Human Approval Gate
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {active.securityPolicy}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onToggleHumanGate(active.id)}
                className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition cursor-pointer ${
                  active.enforceHumanGate ? 'bg-[#008069]' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition ${
                    active.enforceHumanGate ? 'translate-x-4.5' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Sample Payload */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-semibold text-slate-900">
                Sample Webhook / API Payload
              </span>
              <button
                onClick={() => handleCopy('payload', active.samplePayload)}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                {copiedKey === 'payload' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" /> Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" /> Copy JSON
                  </>
                )}
              </button>
            </div>
            <pre className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100">
              {active.samplePayload}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};
