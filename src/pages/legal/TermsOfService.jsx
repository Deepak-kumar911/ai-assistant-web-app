import React from 'react';
import { Link } from 'react-router-dom';
import { FileText, CheckCircle2, AlertTriangle, ShieldCheck, Ban, Mail } from 'lucide-react';
import LegalLayout from '../../components/legal/LegalLayout';
import { LEGAL_CONFIG } from '../../config/legalConfig';

export default function TermsOfService() {
  return (
    <LegalLayout
      badge="Legal Agreement"
      title="Terms of Service"
      subtitle={`Please read these Terms of Service carefully before using ${LEGAL_CONFIG.appName} and its Instagram automation features.`}
    >
      <section className="space-y-3">
        <div className="flex items-center gap-2.5 text-white font-semibold text-lg">
          <FileText className="w-5 h-5 text-[#06B6D4]" />
          <h2>1. Acceptance of Terms</h2>
        </div>
        <p className="text-sm text-[#94A3B8] leading-relaxed">
          By creating an account, connecting a social media profile, or accessing {LEGAL_CONFIG.appName}, you agree to be bound by
          these Terms of Service and our{' '}
          <Link to="/privacy-policy" className="text-[#06B6D4] hover:underline font-medium">
            Privacy Policy
          </Link>. If you are using {LEGAL_CONFIG.appName} on behalf of an organization, you represent that you have the authority
          to bind that organization to these terms.
        </p>
      </section>

      <section className="space-y-3">
        <div className="flex items-center gap-2.5 text-white font-semibold text-lg">
          <ShieldCheck className="w-5 h-5 text-[#06B6D4]" />
          <h2>2. Meta &amp; Instagram Platform Policy Compliance</h2>
        </div>
        <p className="text-sm text-[#94A3B8] leading-relaxed">
          {LEGAL_CONFIG.appName} integrates with the official Meta / Instagram Graph API. By connecting your Instagram Business or
          Creator account, you agree to comply with all applicable Meta Platform Terms, Instagram Terms of Use, and Instagram Community
          Guidelines. You may not use {LEGAL_CONFIG.appName} to circumvent Meta rate limits, spam users, scrape unauthorized data,
          or engage in any activity prohibited by Meta.
        </p>
      </section>

      <section className="space-y-3">
        <div className="flex items-center gap-2.5 text-white font-semibold text-lg">
          <CheckCircle2 className="w-5 h-5 text-[#06B6D4]" />
          <h2>3. Acceptable Use</h2>
        </div>
        <ul className="list-disc pl-5 space-y-2 text-sm text-[#94A3B8] leading-relaxed">
          <li>Use the platform only for lawful business, creator, and customer engagement workflows.</li>
          <li>Do not send unsolicited bulk messages, deceptive promotions, or abusive/harassing automated replies.</li>
          <li>Do not attempt to reverse engineer, disrupt, or bypass security controls, token encryption, or access boundaries.</li>
          <li>Keep your account credentials secure and promptly notify us of any unauthorized access.</li>
        </ul>
      </section>

      <section className="space-y-3">
        <div className="flex items-center gap-2.5 text-white font-semibold text-lg">
          <AlertTriangle className="w-5 h-5 text-[#06B6D4]" />
          <h2>4. User Responsibility for Scheduled Posts &amp; Automated Replies</h2>
        </div>
        <p className="text-sm text-[#94A3B8] leading-relaxed">
          You retain full ownership and responsibility for all content, media, captions, scheduled posts, workflow triggers,
          and AI-generated or rule-based automated replies published through your connected accounts. {LEGAL_CONFIG.appName} acts
          solely as an automation tool executing instructions configured by you. You are responsible for reviewing your AI agent
          prompts, keyword triggers, and scheduled content to ensure accuracy and compliance with applicable laws and platform rules.
        </p>
      </section>

      <section className="space-y-3">
        <div className="flex items-center gap-2.5 text-white font-semibold text-lg">
          <Ban className="w-5 h-5 text-[#06B6D4]" />
          <h2>5. Suspension &amp; Termination</h2>
        </div>
        <p className="text-sm text-[#94A3B8] leading-relaxed">
          You may stop using {LEGAL_CONFIG.appName} and disconnect your Instagram account at any time. We reserve the right to
          suspend or terminate access to the service if you violate these Terms, abuse the Meta / Instagram APIs, or engage in
          activity that poses a security or legal risk to our platform or other users. Upon termination, your access tokens are
          revoked and you may request full data deletion via our{' '}
          <Link to="/data-deletion" className="text-[#06B6D4] hover:underline font-medium">
            Data Deletion page
          </Link>.
        </p>
      </section>

      <section className="space-y-3 pt-2 border-t border-white/10">
        <div className="flex items-center gap-2.5 text-white font-semibold text-lg">
          <Mail className="w-5 h-5 text-[#06B6D4]" />
          <h2>6. Contact Information</h2>
        </div>
        <p className="text-sm text-[#94A3B8] leading-relaxed">
          For questions regarding these Terms of Service, please contact{' '}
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
