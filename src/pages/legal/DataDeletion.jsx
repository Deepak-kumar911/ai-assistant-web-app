import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Trash2,
  CheckCircle2,
  Clock,
  AlertCircle,
  Loader2,
  Unlink,
  Settings,
  Mail,
} from 'lucide-react';
import LegalLayout from '../../components/legal/LegalLayout';
import { LEGAL_CONFIG } from '../../config/legalConfig';

const resolveApiBaseUrl = () => {
  if (import.meta.env.VITE_API_BASE_URL) {
    return import.meta.env.VITE_API_BASE_URL.replace(/\/+$/, '');
  }
  if (import.meta.env.VITE_API_URL) {
    return `${import.meta.env.VITE_API_URL.replace(/\/+$/, '')}/api/v1`;
  }
  return 'http://localhost:5000/api/v1';
};

export default function DataDeletion() {
  const [searchParams] = useSearchParams();
  const confirmationCode = searchParams.get('code')?.trim() || '';

  const [statusData, setStatusData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!confirmationCode) {
      setStatusData(null);
      setError(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    const fetchDeletionStatus = async () => {
      setLoading(true);
      setError(null);
      try {
        const baseUrl = resolveApiBaseUrl();
        const response = await fetch(
          `${baseUrl}/integrations/instagram/data-deletion/status?code=${encodeURIComponent(confirmationCode)}`
        );
        const data = await response.json().catch(() => ({}));
        if (cancelled) return;

        if (!response.ok) {
          setError(data?.message || 'Unable to find a data deletion request for this confirmation code.');
          setStatusData(null);
        } else {
          setStatusData(data?.data || data);
        }
      } catch {
        if (!cancelled) {
          setError('Failed to retrieve deletion status. Please try again later.');
          setStatusData(null);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchDeletionStatus();
    return () => {
      cancelled = true;
    };
  }, [confirmationCode]);

  const formattedTimestamp = (() => {
    const raw = statusData?.updatedAt || statusData?.createdAt || statusData?.timestamp;
    if (!raw) return null;
    const parsed = new Date(raw);
    return Number.isNaN(parsed.getTime()) ? String(raw) : parsed.toLocaleString();
  })();

  const resolvedStatus = statusData?.status || 'pending';
  const isCompleted = String(resolvedStatus).toLowerCase() === 'completed' || String(resolvedStatus).toLowerCase() === 'deleted';

  return (
    <LegalLayout
      badge="User Data & Privacy Control"
      title="Data Deletion Instructions"
      subtitle={`How to remove your Instagram integration and delete your personal data from ${LEGAL_CONFIG.appName}, or check the status of an existing Meta data deletion request.`}
    >
      {/* Live Deletion Status Card when ?code=... is present */}
      {confirmationCode && (
        <section className="rounded-xl border border-[#06B6D4]/30 bg-[#080C14]/80 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2.5">
              <Trash2 className="w-5 h-5 text-[#06B6D4]" />
              <h2 className="text-base sm:text-lg font-semibold text-white">
                Deletion Request Status
              </h2>
            </div>
            <span className="text-xs font-mono px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-[#94A3B8]">
              Code: <span className="text-white">{confirmationCode}</span>
            </span>
          </div>

          {loading && (
            <div className="flex items-center gap-2.5 text-sm text-[#94A3B8] py-2">
              <Loader2 className="w-4 h-4 text-[#06B6D4] animate-spin" />
              <span>Checking deletion request status...</span>
            </div>
          )}

          {!loading && error && (
            <div className="flex items-start gap-2.5 rounded-lg border border-red-500/30 bg-red-500/10 p-3.5 text-sm text-red-300">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-red-400" />
              <span>{error}</span>
            </div>
          )}

          {!loading && !error && statusData && (
            <div className="grid sm:grid-cols-3 gap-3 pt-1">
              <div className="rounded-lg border border-white/10 bg-[#0F172A]/80 p-3.5">
                <p className="text-xs text-[#64748B] mb-1">Confirmation Code</p>
                <p className="text-sm font-mono font-medium text-white break-all">
                  {statusData.confirmationCode || statusData.code || confirmationCode}
                </p>
              </div>
              <div className="rounded-lg border border-white/10 bg-[#0F172A]/80 p-3.5">
                <p className="text-xs text-[#64748B] mb-1">Status</p>
                <div className="flex items-center gap-1.5">
                  {isCompleted ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <Clock className="w-4 h-4 text-[#06B6D4] shrink-0" />
                  )}
                  <span
                    className={`text-sm font-semibold capitalize ${
                      isCompleted ? 'text-emerald-400' : 'text-[#06B6D4]'
                    }`}
                  >
                    {resolvedStatus}
                  </span>
                </div>
              </div>
              <div className="rounded-lg border border-white/10 bg-[#0F172A]/80 p-3.5">
                <p className="text-xs text-[#64748B] mb-1">Timestamp</p>
                <p className="text-sm font-medium text-[#F8FAFC]">
                  {formattedTimestamp || 'Recorded'}
                </p>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Step-by-Step User Data Deletion Instructions */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-white">
          How to Delete Your Data
        </h2>
        <p className="text-sm text-[#94A3B8] leading-relaxed">
          Follow the steps below to disconnect your Instagram account and request complete removal of your data from {LEGAL_CONFIG.appName}:
        </p>

        <div className="space-y-3">
          <div className="rounded-xl border border-white/10 bg-[#080C14]/60 p-4 sm:p-5 flex items-start gap-4">
            <div className="w-8 h-8 rounded-lg bg-[#06B6D4]/15 border border-[#06B6D4]/30 flex items-center justify-center text-sm font-bold text-[#06B6D4] shrink-0">
              1
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-white font-medium text-sm sm:text-base">
                <Unlink className="w-4 h-4 text-[#06B6D4]" />
                <span>Disconnect Instagram in {LEGAL_CONFIG.appName}</span>
              </div>
              <p className="text-sm text-[#94A3B8] leading-relaxed">
                Sign in to your {LEGAL_CONFIG.appName} account, navigate to <span className="text-white">Settings</span> or your
                Instagram Integration panel, and click <span className="text-white">Disconnect</span>. This immediately revokes
                your encrypted OAuth tokens and stops all scheduled posts and automated workflows.
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#080C14]/60 p-4 sm:p-5 flex items-start gap-4">
            <div className="w-8 h-8 rounded-lg bg-[#06B6D4]/15 border border-[#06B6D4]/30 flex items-center justify-center text-sm font-bold text-[#06B6D4] shrink-0">
              2
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-white font-medium text-sm sm:text-base">
                <Settings className="w-4 h-4 text-[#06B6D4]" />
                <span>Remove the App in Facebook / Instagram Settings</span>
              </div>
              <p className="text-sm text-[#94A3B8] leading-relaxed">
                Open your Facebook or Instagram account, go to{' '}
                <span className="text-white">Settings &rarr; Apps and Websites</span>, locate{' '}
                <span className="text-white">{LEGAL_CONFIG.appName}</span>, and click <span className="text-white">Remove</span>.
                Removing the app triggers Meta&apos;s automated data deletion callback and issues a confirmation code.
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#080C14]/60 p-4 sm:p-5 flex items-start gap-4">
            <div className="w-8 h-8 rounded-lg bg-[#06B6D4]/15 border border-[#06B6D4]/30 flex items-center justify-center text-sm font-bold text-[#06B6D4] shrink-0">
              3
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-white font-medium text-sm sm:text-base">
                <Mail className="w-4 h-4 text-[#06B6D4]" />
                <span>Email Support for Full Account Erasure</span>
              </div>
              <p className="text-sm text-[#94A3B8] leading-relaxed">
                To permanently erase your {LEGAL_CONFIG.appName} account, workspace records, and any remaining metadata, send an email to{' '}
                <a
                  href={`mailto:${LEGAL_CONFIG.supportEmail}?subject=Data%20Deletion%20Request`}
                  className="text-[#06B6D4] hover:underline font-medium"
                >
                  {LEGAL_CONFIG.supportEmail}
                </a>{' '}
                from your registered email address with the subject <span className="text-white">&ldquo;Data Deletion Request&rdquo;</span>.
              </p>
            </div>
          </div>
        </div>
      </section>
    </LegalLayout>
  );
}
