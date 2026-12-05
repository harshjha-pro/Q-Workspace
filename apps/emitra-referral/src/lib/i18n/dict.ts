export type Lang = "en" | "hi";

export const dict = {
  en: {
    appName: "eMitra Referral",
    tagline: "RTO registration referrals",
    chooseLanguage: "Choose your language",
    login: "Login",
    nav: {
      home: "Home", referrals: "Referrals", new: "New", money: "Money", profile: "Profile",
      dashboard: "Dashboard", queue: "Queue", settlements: "Settlements", search: "Search", more: "More",
    },
    stub: { pending: "Design pending", note: "This screen will be built from the UI reference images." },
    offline: "You are offline – changes are saved on this phone",
  },
  hi: {
    appName: "ई-मित्र रेफ़रल",
    tagline: "आरटीओ पंजीकरण रेफ़रल",
    chooseLanguage: "अपनी भाषा चुनें",
    login: "लॉगिन करें",
    nav: {
      home: "होम", referrals: "रेफ़रल", new: "नया", money: "पैसा", profile: "प्रोफ़ाइल",
      dashboard: "डैशबोर्ड", queue: "कतार", settlements: "सेटलमेंट", search: "खोजें", more: "और",
    },
    stub: { pending: "डिज़ाइन बाकी", note: "यह स्क्रीन UI संदर्भ चित्रों से बनाई जाएगी।" },
    offline: "आप ऑफ़लाइन हैं – बदलाव इस फ़ोन पर सहेजे गए हैं",
  },
} as const satisfies Record<Lang, unknown>;

export type Dict = (typeof dict)["en"];
