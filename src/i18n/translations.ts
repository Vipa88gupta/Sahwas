import type { LanguageCode } from '../types';

export interface Translations {
  brand: string;
  sampleNotice: string;
  nav: {
    explore: string;
    roommates: string;
    bookings: string;
    manager: string;
    admin: string;
    policies: string;
    signIn: string;
    signOut: string;
    account: string;
  };
  hero: {
    kicker: string;
    title: string;
    subtitle: string;
    ctaPrimary: string;
    ctaSecondary: string;
    freeNote: string;
  };
  sections: {
    selectOrg: string;
    selectOrgSub: string;
    listingsTitle: string;
    listingsSub: string;
    assistantTitle: string;
    assistantSub: string;
    askBroker: string;
    pendingHiddenNote: string;
  };
  roommates: {
    title: string;
    subtitle: string;
    profileTab: string;
    requirementsTab: string;
    matchesTab: string;
    saveProfile: string;
    findMatches: string;
    topThreeHeading: string;
    scoreDisclaimer: string;
    contactHiddenNote: string;
    connectBtn: string;
    connectedLabel: string;
    pendingLabel: string;
    unmatchBtn: string;
    blockBtn: string;
    reportBtn: string;
    noMatches: string;
  };
  bookings: {
    title: string;
    subtitle: string;
    empty: string;
    paySeatLock: string;
    requestRefund: string;
    releasePayout: string;
    cancel: string;
    testModeBanner: string;
    receiptTitle: string;
    feeSplitHeading: string;
  };
  statuses: Record<string, string>;
  verification: Record<string, string>;
  common: {
    search: string;
    city: string;
    allCities: string;
    budget: string;
    moveIn: string;
    amenities: string;
    institute: string;
    allOrgs: string;
    save: string;
    submit: string;
    close: string;
    updated: string;
    loading: string;
    signInRequired: string;
    demoMode: string;
  };
}

export const TRANSLATIONS: Record<LanguageCode, Translations> = {
  en: {
    brand: 'Sahwas',
    sampleNotice: 'Demo preview using clearly labeled sample listings, organizations, and profiles. No real ID documents or live payments are processed.',
    nav: {
      explore: 'Explore',
      roommates: 'Roommates',
      bookings: 'Bookings',
      manager: 'Manager',
      admin: 'Admin',
      policies: 'Policies',
      signIn: 'Sign in',
      signOut: 'Sign out',
      account: 'Account',
    },
    hero: {
      kicker: 'India · Free for students & interns',
      title: 'Verified housing and compatible roommates near your campus or office',
      subtitle:
        'Select your institute or employer, compare reviewed accommodation listings, match with up to three compatible roommates, and lock your seat with a transparent 72-hour full refund window.',
      ctaPrimary: 'Browse institutes & stays',
      ctaSecondary: 'Find roommates',
      freeNote: 'Clients use Sahwas free. Institute registration is free. Seat-lock test payments use configurable fee transparency.',
    },
    sections: {
      selectOrg: 'Select an institute or employer',
      selectOrgSub: 'Only organizations marked verified or demo-verified are shown publicly. Pending submissions stay hidden until admin review.',
      listingsTitle: 'Accommodation listings',
      listingsSub: 'Filter by city, institute, budget, move-in date, and amenities.',
      assistantTitle: 'One-to-one housing assistant',
      assistantSub: 'Answers strictly from app listings, organizations, and booking rules. Offers a broker/manager handoff when unsure.',
      askBroker: 'Request broker / manager contact',
      pendingHiddenNote: 'Pending organizations are reviewed in Admin before appearing here.',
    },
    roommates: {
      title: 'Roommate matching',
      subtitle: 'Complete your profile and submit separate requirements to see your top three equally weighted matches in the same city.',
      profileTab: 'My profile',
      requirementsTab: 'Requirements',
      matchesTab: 'Top 3 matches',
      saveProfile: 'Save profile',
      findMatches: 'Run matching',
      topThreeHeading: 'Top three compatible profiles',
      scoreDisclaimer: 'Indicative score equally weighted across location, budget, lifestyle, and move-in date. Not a compatibility guarantee.',
      contactHiddenNote: 'Phone number, email, and direct contact details remain hidden until both people accept a connection.',
      connectBtn: 'Request to connect',
      connectedLabel: 'Mutually connected',
      pendingLabel: 'Request sent',
      unmatchBtn: 'Unmatch',
      blockBtn: 'Block',
      reportBtn: 'Report',
      noMatches: 'No eligible unblocked profiles found in this city yet. Try updating your city or unblocking profiles.',
    },
    bookings: {
      title: 'Bookings & transactions',
      subtitle: 'Track inquiries, broker confirmations, test-mode seat-lock payments, 72-hour refund eligibility, and payout splits.',
      empty: 'No bookings yet. Open any accommodation listing to send an inquiry to its broker or manager.',
      paySeatLock: 'Pay seat-lock (Test Mode)',
      requestRefund: 'Cancel & request full refund',
      releasePayout: 'Simulate window end & release payout',
      cancel: 'Cancel inquiry',
      testModeBanner: 'Payment Test Mode — No real money is charged and no real payment success is claimed.',
      receiptTitle: 'Test-mode receipt',
      feeSplitHeading: 'Transparent booking fee split',
    },
    statuses: {
      inquiry: 'Inquiry',
      awaiting_manager: 'Awaiting broker/manager',
      confirmed: 'Confirmed',
      payment_pending: 'Payment pending',
      refund_window: 'Refund window',
      completed: 'Completed',
      cancelled: 'Cancelled',
    },
    verification: {
      unverified: 'Unverified',
      pending: 'Pending review',
      demo_verified: 'Demo verified',
      verified: 'Verified',
      rejected: 'Rejected',
    },
    common: {
      search: 'Search area, listing, or institute',
      city: 'City',
      allCities: 'All cities',
      budget: 'Max rent / mo',
      moveIn: 'Move-in by',
      amenities: 'Amenities',
      institute: 'Institute / Employer',
      allOrgs: 'All verified organizations',
      save: 'Save',
      submit: 'Submit',
      close: 'Close',
      updated: 'Updated',
      loading: 'Loading...',
      signInRequired: 'Sign in with Google to save changes to your account.',
      demoMode: 'Demo / Test mode',
    },
  },
  hi: {
    brand: 'सहवास (Sahwas)',
    sampleNotice: 'यह डेमो पूर्वावलोकन है जिसमें स्पष्ट रूप से चिह्नित नमूना सूची, संस्थान और प्रोफ़ाइल शामिल हैं। कोई वास्तविक पहचान दस्तावेज़ या लाइव भुगतान संसाधित नहीं किया जाता।',
    nav: {
      explore: 'खोजें',
      roommates: 'रूममेट',
      bookings: 'बुकिंग',
      manager: 'मैनेजर',
      admin: 'एडमिन',
      policies: 'नीतियाँ',
      signIn: 'साइन इन',
      signOut: 'साइन आउट',
      account: 'खाता',
    },
    hero: {
      kicker: 'भारत · छात्रों और इंटर्न के लिए निःशुल्क',
      title: 'अपने कैंपस या ऑफ़िस के पास सत्यापित आवास और अनुकूल रूममेट खोजें',
      subtitle:
        'अपना संस्थान या नियोक्ता चुनें, आवास सूची देखें, समान प्राथमिकता वाले शीर्ष तीन रूममेट प्रोफ़ाइल देखें और 72 घंटे की पूर्ण रिफ़ंड अवधि के साथ सीट सुरक्षित करें।',
      ctaPrimary: 'संस्थान और आवास देखें',
      ctaSecondary: 'रूममेट खोजें',
      freeNote: 'ग्राहकों के लिए सहवास निःशुल्क है। संस्थान पंजीकरण निःशुल्क है। सीट-लॉक टेस्ट भुगतान में शुल्क विभाजन पहले ही दिखाया जाता है।',
    },
    sections: {
      selectOrg: 'संस्थान या नियोक्ता चुनें',
      selectOrgSub: 'केवल सत्यापित या डेमो-सत्यापित संस्थान सार्वजनिक रूप से दिखते हैं। लंबित अनुरोध एडमिन समीक्षा के बाद दिखाई देंगे।',
      listingsTitle: 'आवास सूची',
      listingsSub: 'शहर, संस्थान, बजट, मूव-इन तिथि और सुविधाओं के अनुसार फ़िल्टर करें।',
      assistantTitle: 'व्यक्तिगत आवास सहायक',
      assistantSub: 'केवल ऐप में उपलब्ध जानकारी, आवास और बुकिंग नियमों से उत्तर देता है। जानकारी न होने पर ब्रोकर या मैनेजर से जोड़ने का विकल्प देता है।',
      askBroker: 'ब्रोकर / मैनेजर से संपर्क का अनुरोध करें',
      pendingHiddenNote: 'लंबित संस्थान एडमिन समीक्षा के बाद यहाँ दिखाई देंगे।',
    },
    roommates: {
      title: 'रूममेट मिलान',
      subtitle: 'अपनी प्रोफ़ाइल पूरी करें और अलग से आवश्यकता फ़ॉर्म भरें ताकि उसी शहर में शीर्ष तीन अनुकूल प्रोफ़ाइल देख सकें।',
      profileTab: 'मेरी प्रोफ़ाइल',
      requirementsTab: 'आवश्यकताएँ',
      matchesTab: 'शीर्ष 3 मिलान',
      saveProfile: 'प्रोफ़ाइल सहेजें',
      findMatches: 'मिलान देखें',
      topThreeHeading: 'शीर्ष तीन अनुकूल प्रोफ़ाइल',
      scoreDisclaimer: 'स्थान, बजट, जीवनशैली और मूव-इन तिथि के बराबर भार पर आधारित सांकेतिक स्कोर। यह किसी गारंटी के रूप में नहीं है।',
      contactHiddenNote: 'फ़ोन नंबर, ईमेल और सीधे संपर्क विवरण तब तक छिपे रहते हैं जब तक दोनों व्यक्ति कनेक्शन स्वीकार न कर लें।',
      connectBtn: 'कनेक्ट अनुरोध भेजें',
      connectedLabel: 'आपसी कनेक्शन स्वीकृत',
      pendingLabel: 'अनुरोध भेजा गया',
      unmatchBtn: 'अनमॅच',
      blockBtn: 'ब्लॉक करें',
      reportBtn: 'रिपोर्ट करें',
      noMatches: 'इस शहर में कोई अन्य उपलब्ध प्रोफ़ाइल नहीं मिली। शहर बदलकर या ब्लॉक सूची देखकर प्रयास करें।',
    },
    bookings: {
      title: 'बुकिंग और लेन-देन',
      subtitle: 'पूछताछ, ब्रोकर पुष्टि, टेस्ट-मोड सीट-लॉक भुगतान, 72 घंटे की रिफ़ंड अवधि और पेआउट विभाजन देखें।',
      empty: 'अभी कोई बुकिंग नहीं है। ब्रोकर या मैनेजर से पूछताछ करने के लिए किसी आवास सूची को खोलें।',
      paySeatLock: 'सीट-लॉक भुगतान (टेस्ट मोड)',
      requestRefund: 'रद्द करें और पूर्ण रिफ़ंड मांगें',
      releasePayout: 'अवधि पूर्ण करें और पेआउट रिलीज़ करें',
      cancel: 'पूछताछ रद्द करें',
      testModeBanner: 'भुगतान टेस्ट मोड — कोई वास्तविक पैसा नहीं काटा जाता और न ही किसी वास्तविक भुगतान की पुष्टि का दावा किया जाता है।',
      receiptTitle: 'टेस्ट-मोड रसीद',
      feeSplitHeading: 'पारदर्शी बुकिंग शुल्क विभाजन',
    },
    statuses: {
      inquiry: 'पूछताछ',
      awaiting_manager: 'ब्रोकर/मैनेजर की प्रतीक्षा',
      confirmed: 'पुष्टि की गई',
      payment_pending: 'भुगतान लंबित',
      refund_window: 'रिफ़ंड अवधि',
      completed: 'पूर्ण',
      cancelled: 'रद्द',
    },
    verification: {
      unverified: 'असत्यापित',
      pending: 'समीक्षा लंबित',
      demo_verified: 'डेमो सत्यापित',
      verified: 'सत्यापित',
      rejected: 'अस्वीकृत',
    },
    common: {
      search: 'क्षेत्र, आवास या संस्थान खोजें',
      city: 'शहर',
      allCities: 'सभी शहर',
      budget: 'अधिकतम किराया / माह',
      moveIn: 'मूव-इन तिथि',
      amenities: 'सुविधाएँ',
      institute: 'संस्थान / नियोक्ता',
      allOrgs: 'सभी सत्यापित संस्थान',
      save: 'सहेजें',
      submit: 'जमा करें',
      close: 'बंद करें',
      updated: 'अद्यतन',
      loading: 'लोड हो रहा है...',
      signInRequired: 'परिवर्तन सहेजने के लिए Google से साइन इन करें।',
      demoMode: 'डेमो / टेस्ट मोड',
    },
  },
};
