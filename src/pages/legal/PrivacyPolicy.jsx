import React from 'react';
import { Link } from 'react-router-dom';
import { Shield, Lock, Database, KeyRound, Trash2, Mail, Server } from 'lucide-react';
import LegalLayout from '../../components/legal/LegalLayout';
import { LEGAL_CONFIG } from '../../config/legalConfig';

const PERMISSIONS = [
  {
    scope: 'instagram_business_basic',
    purpose: 'Read your connected Instagram Business/Creator profile metadata (username, account ID, profile picture) to display and manage your connected account.',
  },
  {
    scope: 'instagram_business_content_publish',
    purpose: 'Publish scheduled posts, reels, and media carousels to your Instagram account at your explicitly configured times.',
  },
  {
    scope: 'instagram_business_manage_comments',
    purpose: 'Monitor incoming comments on your posts and execute automated or AI-assisted comment replies configured in your workflows.',
  },
  {
    scope: 'instagram_business_manage_messages',
    purpose: 'Receive webhook notifications for incoming Direct Messages and proxy live conversations and replies through the Automate AI inbox.',
  },
  {
    scope: 'instagram_business_manage_insights',
    purpose: 'Fetch account and media performance metrics (reach, impressions, engagement) for display in your analytics dashboard.',
  },
];

export default function PrivacyPolicy() {
  return (
    <LegalLayout
      badge="Privacy & Security"
      title="Privacy Policy"
      subtitle={`How ${LEGAL_CONFIG.appName} collects, processes, and protects your data when you use our SaaS platform and Meta / Instagram Graph API integrations.`}
    >
      <section className="space-y-3">
        <div className="flex items-center gap-2.5 text-white font-semibold text-lg">
          <Shield className="w-5 h-5 text-[#06B6D4]" />
          <h2>1. Overview &amp; Scope</h2>
        </div>
        <p className="text-sm text-[#94A3B8] leading-relaxed">
          {LEGAL_CONFIG.appName} (&ldquo;we&rdquo;, &ldquo;our&rdquo;, or &ldquo;us&rdquo;) provides AI-powered social media automation,
          content scheduling, workflow orchestration, and unified inbox tools. This Privacy Policy explains how we handle
          personal and business data collected through our web application and our official Meta / Instagram Graph API integration.
        </p>
      </section>

      <section className="space-y-3">
        <div className="flex items-center gap-2.5 text-white font-semibold text-lg">
          <Database className="w-5 h-5 text-[#06B6D4]" />
          <h2>2. Data We Collect</h2>
        </div>
        <ul className="list-disc pl-5 space-y-2 text-sm text-[#94A3B8] leading-relaxed">
          <li>
            <span className="text-white font-medium">Account Information:</span> Name, email address, authentication credentials (or Google OAuth profile),
            and workspace settings you provide when registering for {LEGAL_CONFIG.appName}.
          </li>
          <li>
            <span className="text-white font-medium">Connected Instagram Account Data:</span> Instagram Business/Creator user ID, username,
            profile metadata, and encrypted OAuth access tokens authorized by you.
          </li>
          <li>
            <span className="text-white font-medium">Automation &amp; Publishing Configuration:</span> Scheduled post captions, media URLs,
            workflow triggers, keyword rules, and AI agent instructions you create.
          </li>
          <li>
            <span className="text-white font-medium">Operational &amp; Webhook Metadata:</span> Delivery logs, task execution statuses,
            and error diagnostics required to keep automations reliable.
          </li>
        </ul>
      </section>

      <section className="space-y-4">
        <div className="flex items-center gap-2.5 text-white font-semibold text-lg">
          <KeyRound className="w-5 h-5 text-[#06B6D4]" />
          <h2>3. Meta &amp; Instagram Graph API Permissions</h2>
        </div>
        <p className="text-sm text-[#94A3B8] leading-relaxed">
          We request only the minimum Instagram Graph API permissions necessary to deliver the features you enable:
        </p>
        <div className="grid gap-3">
          {PERMISSIONS.map((item) => (
            <div
              key={item.scope}
              className="rounded-xl border border-white/10 bg-[#080C14]/60 p-4 flex flex-col gap-1.5"
            >
              <code className="text-xs font-mono text-[#06B6D4] bg-[#06B6D4]/10 px-2 py-0.5 rounded w-fit border border-[#06B6D4]/25">
                {item.scope}
              </code>
              <p className="text-sm text-[#94A3B8] leading-relaxed">{item.purpose}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center gap-2.5 text-white font-semibold text-lg">
          <Server className="w-5 h-5 text-[#06B6D4]" />
          <h2>4. Live DM Proxying &amp; Ephemeral Caching</h2>
        </div>
        <div className="rounded-xl border border-[#06B6D4]/25 bg-[#06B6D4]/5 p-4 space-y-2 text-sm text-[#94A3B8] leading-relaxed">
          <p>
            <span className="text-white font-medium">Zero Durable Storage of Instagram DM Bodies:</span> {LEGAL_CONFIG.appName} operates
            a live DM proxy architecture. Instagram Direct Message text bodies are streamed and proxied directly from Meta&apos;s Graph API
            for real-time display and AI/workflow processing—we do <span className="text-white font-medium">not</span> persist Instagram DM message
            bodies in durable database storage.
          </p>
          <p>
            <span className="text-white font-medium">60-Second Redis Cache:</span> To ensure responsive inbox loading and respect API rate limits,
            conversation metadata and transient payloads may be cached in memory (Redis) with a strict <span className="text-white font-medium">60-second TTL</span>,
            after which they automatically expire.
          </p>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center gap-2.5 text-white font-semibold text-lg">
          <Lock className="w-5 h-5 text-[#06B6D4]" />
          <h2>5. Security &amp; Token Encryption</h2>
        </div>
        <p className="text-sm text-[#94A3B8] leading-relaxed">
          All Instagram and Meta OAuth access tokens are encrypted at rest using <span className="text-white font-medium">AES-256-GCM</span>{' '}
          authenticated encryption with unique initialization vectors and integrity authentication tags. All data in transit between
          your browser, {LEGAL_CONFIG.appName} servers, and Meta&apos;s APIs is protected via TLS/HTTPS.
        </p>
      </section>

      <section className="space-y-3">
        <div className="flex items-center gap-2.5 text-white font-semibold text-lg">
          <Trash2 className="w-5 h-5 text-[#06B6D4]" />
          <h2>6. Data Retention &amp; Deletion Rights</h2>
        </div>
        <p className="text-sm text-[#94A3B8] leading-relaxed">
          You may disconnect your Instagram account or request complete deletion of your data at any time. Disconnecting your integration
          immediately revokes stored tokens and halts all active automations. We also support Meta&apos;s automated Data Deletion Callback.
          For step-by-step instructions or to check a deletion confirmation code, visit our{' '}
          <Link to="/data-deletion" className="text-[#06B6D4] hover:underline font-medium">
            Data Deletion page
          </Link>.
        </p>
      </section>

      <section className="space-y-3 pt-2 border-t border-white/10">
        <div className="flex items-center gap-2.5 text-white font-semibold text-lg">
          <Mail className="w-5 h-5 text-[#06B6D4]" />
          <h2>7. Contact Us</h2>
        </div>
        <p className="text-sm text-[#94A3B8] leading-relaxed">
          If you have any questions about this Privacy Policy or our data practices, please contact us at{' '}
          <a
            href={`mailto:${LEGAL_CONFIG.supportEmail}`}
            className="text-[#06B6D4] hover:underline font-medium"
          >
            {LEGAL_CONFIG.supportEmail}
          </a>.
        </p>
      </section>
    </LegalLayout>
  );
}
