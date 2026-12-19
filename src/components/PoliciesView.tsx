import { useState } from 'react';
import type { LegalPageContent } from '../types';

interface PoliciesViewProps {
  content: LegalPageContent;
  isAdmin: boolean;
  onSave: (next: LegalPageContent) => void;
}

const TABS: { key: keyof LegalPageContent; label: string }[] = [
  { key: 'privacy', label: 'Privacy Policy' },
  { key: 'safety', label: 'Safety Guidelines' },
  { key: 'cancellation', label: 'Cancellation & Refunds' },
  { key: 'terms', label: 'Terms of Use' },
];

export function PoliciesView({ content, isAdmin, onSave }: PoliciesViewProps) {
  const [active, setActive] = useState<keyof LegalPageContent>('privacy');
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(content[active]);

  const selectTab = (key: keyof LegalPageContent) => {
    setActive(key);
    setDraft(content[key]);
    setEditing(false);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-[#181A1F]">
          Trust, privacy & policies
        </h1>
        <p className="text-sm text-[#5A5F69] mt-1">
          Editable placeholder copy for product review. These drafts do not constitute legal advice or compliance certification.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EFECE6] rounded-lg w-fit">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => selectTab(t.key)}
            className={`px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              active === t.key ? 'bg-white text-[#181A1F] shadow-sm' : 'text-[#5A5F69] hover:text-[#181A1F]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="bg-white border border-[#E5E3DD] rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-4 border-b border-[#E5E3DD] pb-3">
          <h2 className="font-display text-base font-semibold text-[#181A1F]">
            {TABS.find((t) => t.key === active)?.label}
          </h2>
          {isAdmin && !editing && (
            <button
              type="button"
              onClick={() => {
                setDraft(content[active]);
                setEditing(true);
              }}
              className="text-xs font-medium text-[#1B3B5F] hover:underline"
            >
              Edit placeholder copy
            </button>
          )}
        </div>

        {editing ? (
          <div className="space-y-3">
            <label htmlFor="legal-editor" className="sr-only">
              Edit policy text
            </label>
            <textarea
              id="legal-editor"
              rows={10}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              className="w-full border border-[#E5E3DD] rounded-lg p-3 text-sm leading-relaxed text-[#181A1F]"
            />
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  onSave({ ...content, [active]: draft });
                  setEditing(false);
                }}
                className="px-4 py-2 text-xs font-medium bg-[#1B3B5F] text-white rounded-lg"
              >
                Save copy
              </button>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="px-4 py-2 text-xs text-[#5A5F69]"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <div className="text-sm text-[#32363E] leading-7 whitespace-pre-line">
            {content[active]}
          </div>
        )}
      </div>
    </div>
  );
}
