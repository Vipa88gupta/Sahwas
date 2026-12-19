import React, { useEffect, useRef, useState } from 'react';
import { MessageSquare, Send, UserRoundCheck, X } from 'lucide-react';
import type { ChatMessage, LanguageCode, Listing, Organization, PlatformSettings } from '../types';
import { formatMoney } from '../config/regions';

interface AssistantDrawerProps {
  open: boolean;
  onClose: () => void;
  language: LanguageCode;
  selectedOrg: Organization | null;
  organizations: Organization[];
  listings: Listing[];
  settings: PlatformSettings;
  onRequestBrokerContact: (listing?: Listing) => void;
}

export function AssistantDrawer({
  open,
  onClose,
  language,
  selectedOrg,
  organizations,
  listings,
  settings,
  onRequestBrokerContact,
}: AssistantDrawerProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (messages.length === 0) {
      setMessages([
        {
          id: 'welcome',
          role: 'assistant',
          text:
            language === 'hi'
              ? `नमस्ते! मैं सहवास सहायक हूँ। मैं केवल ऐप में उपलब्ध ${selectedOrg ? selectedOrg.name + ' और ' : ''}सत्यापित आवास, रूममेट मिलान और बुकिंग शुल्क नियमों (${settings.bookingFeeRatePct}% शुल्क, ${settings.refundWindowHours} घंटे रिफ़ंड अवधि) से जुड़ी जानकारी दे सकता हूँ। आज मैं आपकी क्या मदद करूँ?`
              : `Hello! I’m the Sahwas housing assistant. I only answer from information inside the app${selectedOrg ? ` (currently focused on ${selectedOrg.name})` : ''}: verified listings, roommate matching rules, and booking fees (${settings.bookingFeeRatePct}% fee, ${settings.refundWindowHours}-hour refund window). How can I help?`,
          createdAt: new Date().toISOString(),
        },
      ]);
    }
  }, [language, selectedOrg, settings.bookingFeeRatePct, settings.refundWindowHours, messages.length]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  if (!open) return null;

  const publicOrgs = organizations.filter(
    (o) => o.verificationStatus === 'verified' || o.verificationStatus === 'demo_verified',
  );
  const publicListings = listings.filter(
    (l) =>
      l.status === 'active' &&
      (l.verificationStatus === 'verified' || l.verificationStatus === 'demo_verified'),
  );

  const buildContextString = () => {
    const policy = `Policy: Clients & institute registration are FREE. Seat-lock booking fee is ${settings.bookingFeeRatePct}% (split ${settings.platformSplitPct}% platform / ${settings.instituteSplitPct}% institute). Full refund window is ${settings.refundWindowHours} hours after payment. All demo payments run in Test Mode. Direct roommate phone/email stay hidden until mutual accept. Roommate matching ranks top 3 in the same city using equally weighted 25% factors: location, budget, lifestyle, and move-in date (tie-breaker favors same institute).`;
    const orgLines = publicOrgs.map(
      (o) =>
        `Org: ${o.name} | Type: ${o.type} | City: ${o.city} (${o.area}) | Status: ${o.verificationStatus} (sample=${o.isSample}) | Notes: ${o.description} ${o.housingNotes || ''}`,
    );
    const listingLines = publicListings.map(
      (l) =>
        `Listing: ${l.title} | City: ${l.city}, ${l.area} | Org: ${l.orgName} | Rent: ${formatMoney(l.monthlyRent, l.currency)}/mo | Deposit: ${formatMoney(l.deposit, l.currency)} | Seat-lock: ${formatMoney(l.seatLockAmount, l.currency)} | Seats: ${l.availableSeats} | Type: ${l.occupancyType} | Gender: ${l.genderPreference} | Available: ${l.availableFrom} | Amenities: ${l.amenities.join(', ')} | Rules: ${l.houseRules.join('; ')} | Status: ${l.verificationStatus} (sample=${l.isSample})`,
    );
    const focus = selectedOrg ? `Currently selected organization: ${selectedOrg.name} (${selectedOrg.city}).` : 'No single organization selected.';
    return [policy, focus, ...orgLines, ...listingLines].join('\n');
  };

  const sendMessage = async (textToSend?: string) => {
    const trimmed = (textToSend ?? input).trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          language,
          context: buildContextString(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: 'assistant',
            text:
              data.error ||
              (language === 'hi'
                ? 'सहायक सेवा अभी उपलब्ध नहीं है। आप नीचे बटन से ब्रोकर या मैनेजर से संपर्क का अनुरोध कर सकते हैं।'
                : 'The assistant is unavailable right now. You can request broker or manager contact below.'),
            suggestBroker: true,
            isError: true,
            createdAt: new Date().toISOString(),
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            text: data.reply,
            suggestBroker: Boolean(data.suggestBroker),
            createdAt: new Date().toISOString(),
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          text:
            language === 'hi'
              ? 'नेटवर्क समस्या के कारण उत्तर नहीं मिल सका। कृपया ब्रोकर या मैनेजर से सीधे जुड़ें।'
              : 'Network error reaching the assistant. You can request contact with a broker or manager directly.',
          suggestBroker: true,
          isError: true,
          createdAt: new Date().toISOString(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const prompts =
    language === 'hi'
      ? [
          'सीट-लॉक शुल्क और रिफ़ंड नियम क्या हैं?',
          'रूममेट मिलान कैसे काम करता है?',
          selectedOrg ? `${selectedOrg.name} के पास कौन से आवास उपलब्ध हैं?` : 'बेंगलुरु में कौन से आवास हैं?',
        ]
      : [
          'How do seat-lock fees and the refund window work?',
          'How does roommate matching rank profiles?',
          selectedOrg ? `What stays are available near ${selectedOrg.name}?` : 'What listings are in Bengaluru?',
        ];

  const firstOrgListing = selectedOrg
    ? publicListings.find((l) => l.orgId === selectedOrg.id) || publicListings[0]
    : publicListings[0];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-end bg-black/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Sahwas housing assistant"
    >
      <div className="w-full sm:max-w-md h-[88vh] sm:h-full bg-white border-t sm:border-t-0 sm:border-l border-[#E5E3DD] rounded-t-2xl sm:rounded-none flex flex-col">
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[#E5E3DD]">
          <div className="flex items-center gap-2.5 min-w-0">
            <MessageSquare className="w-4 h-4 text-[#1B3B5F] shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display text-sm font-semibold text-[#181A1F] truncate">
                {language === 'hi' ? 'व्यक्तिगत आवास सहायक' : 'One-to-one housing assistant'}
              </h2>
              <p className="text-[11px] text-[#5A5F69] truncate">
                {language === 'hi'
                  ? 'केवल ऐप जानकारी पर आधारित · संदेह होने पर ब्रोकर से जोड़ें'
                  : 'Grounded in app data · Handoff to broker when needed'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close assistant"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[#5A5F69] hover:bg-[#F3F1EC] hover:text-[#181A1F] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[88%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                  m.role === 'user'
                    ? 'bg-[#1B3B5F] text-white'
                    : m.isError
                      ? 'bg-[#FEF3F2] border border-[#FECDCA] text-[#912018]'
                      : 'bg-[#F3F1EC] text-[#181A1F]'
                }`}
              >
                {m.text}
              </div>
              {m.suggestBroker && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onRequestBrokerContact(firstOrgListing);
                  }}
                  className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#1B3B5F] underline underline-offset-4 hover:text-[#142C47]"
                >
                  <UserRoundCheck className="w-3.5 h-3.5" />
                  {language === 'hi'
                    ? 'ब्रोकर / मैनेजर से संपर्क का अनुरोध करें'
                    : 'Request broker / manager contact'}
                </button>
              )}
            </div>
          ))}
          {loading && (
            <div className="text-xs text-[#5A5F69]">
              {language === 'hi' ? 'ऐप जानकारी जाँच रहे हैं...' : 'Checking app listings & policy...'}
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <div className="px-5 py-3 border-t border-[#E5E3DD] bg-[#F8F7F4] space-y-2.5 pb-safe">
          <div className="flex flex-wrap gap-1.5">
            {prompts.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => sendMessage(p)}
                disabled={loading}
                className="text-left text-[11px] text-[#1B3B5F] bg-white border border-[#E5E3DD] rounded-md px-2.5 py-1.5 hover:border-[#1B3B5F] transition-colors"
              >
                {p}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="flex items-center gap-2"
          >
            <label htmlFor="assistant-input" className="sr-only">
              Ask about listings, organizations, or booking steps
            </label>
            <input
              id="assistant-input"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                language === 'hi'
                  ? 'आवास, शुल्क या रूममेट नियम पूछें...'
                  : 'Ask about housing, fees, or matching...'
              }
              className="flex-1 min-h-[44px] bg-white border border-[#E5E3DD] rounded-lg px-3 text-sm text-[#181A1F] placeholder:text-[#767B85]"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message"
              className="min-w-[44px] min-h-[44px] bg-[#1B3B5F] text-white rounded-lg flex items-center justify-center hover:bg-[#142C47] disabled:opacity-50 transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
