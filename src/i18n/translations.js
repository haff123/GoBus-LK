export const SUPPORTED_LANGUAGES = [
  { code: 'en', label: 'English', nativeLabel: 'EN' },
  { code: 'ta', label: 'Tamil', nativeLabel: 'தமிழ்' },
  { code: 'si', label: 'Sinhala', nativeLabel: 'සිංහල' },
];

export const TRANSLATIONS = {
  en: {
    'nav.home': 'Home',
    'nav.findBus': 'Find Bus',
    'nav.bookBus': 'Book Bus',
    'nav.planner': 'Transfer Planner',
    'nav.guardian': 'Journey Guardian',
    'nav.trackBus': 'Track Bus',
    'nav.myBookings': 'My Bookings',
    'nav.qrStops': 'QR Stops',
    'nav.alerts': 'Alerts',
    'nav.community': 'Community',
    'nav.driver': 'Driver',
    'nav.operator': 'Operator',
    'nav.about': 'About',
    'search.findMyBus': 'Find My Bus',
    'search.from': 'Starting Location',
    'search.to': 'Destination',
  },
  ta: {
    'nav.home': 'முகப்பு',
    'nav.findBus': 'பேருந்து தேடு',
    'nav.bookBus': 'பேருந்து முன்பதிவு',
    'nav.planner': 'மாற்றுப் பயணம்',
    'nav.guardian': 'பயண காவலர்',
    'nav.trackBus': 'நேரலை கண்காணிப்பு',
    'nav.myBookings': 'என் முன்பதிவுகள்',
    'nav.qrStops': 'QR நிறுத்தங்கள்',
    'nav.alerts': 'சேவை எச்சரிக்கைகள்',
    'nav.community': 'சமூக தகவல்',
    'nav.driver': 'சாரதி',
    'nav.operator': 'நிர்வாகி',
    'nav.about': 'பற்றி',
    'search.findMyBus': 'பேருந்தைக் கண்டுபிடி',
    'search.from': 'புறப்படும் இடம்',
    'search.to': 'சேரும் இடம்',
  },
  si: {
    'nav.home': 'මුල් පිටුව',
    'nav.findBus': 'බස් සොයන්න',
    'nav.bookBus': 'බස් වෙන්කරන්න',
    'nav.planner': 'මාරු සැලසුම',
    'nav.guardian': 'ගමන් ආරක්ෂක',
    'nav.trackBus': 'බස් ලුහුබැඳීම',
    'nav.myBookings': 'මගේ වෙන්කිරීම්',
    'nav.qrStops': 'QR නැවතුම්',
    'nav.alerts': 'සේවා ඇඟවීම්',
    'nav.community': 'ප්‍රජා වාර්තා',
    'nav.driver': 'රියදුරු',
    'nav.operator': 'මෙහෙයුම්',
    'nav.about': 'අප ගැන',
    'search.findMyBus': 'බස් රථය සොයන්න',
    'search.from': 'ආරම්භක ස්ථානය',
    'search.to': 'ගමනාන්තය',
  },
};

export function translateKey(lang, key) {
  const dict = TRANSLATIONS[lang] || TRANSLATIONS.en;
  return dict[key] || TRANSLATIONS.en[key] || key;
}

