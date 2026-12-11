import { createContext, ReactNode, useContext, useEffect, useState } from "react";

export type Lang = "en" | "bn";

const STORAGE_KEY = "wls_lang";

const DICT: Record<string, { en: string; bn: string }> = {
  // Public Nav
  "nav.about": { en: "About", bn: "আমাদের সম্পর্কে" },
  "nav.work": { en: "Work", bn: "প্রজেক্ট" },
  "nav.services": { en: "Services", bn: "সার্ভিস" },
  "nav.courses": { en: "Courses", bn: "কোর্স" },
  "nav.pricing": { en: "Pricing", bn: "প্যাকেজ" },
  "nav.team": { en: "Team", bn: "টিম" },
  "nav.join": { en: "Join Team", bn: "টিমে যোগ দিন" },
  "nav.contact": { en: "Contact", bn: "যোগাযোগ" },
  "nav.login": { en: "Login", bn: "লগইন" },
  "nav.register": { en: "Register", bn: "রেজিস্ট্রেশন" },
  "nav.portal": { en: "My Portal", bn: "আমার পোর্টাল" },
  "nav.admin": { en: "Admin Panel", bn: "অ্যাডমিন প্যানেল" },
  "nav.student": { en: "Student Portal", bn: "স্টুডেন্ট পোর্টাল" },
  "nav.website": { en: "Website", bn: "ওয়েবসাইট" },
  "nav.backWebsite": { en: "← Back to website", bn: "← ওয়েবসাইটে ফিরুন" },

  // Hero & Public Sections
  "hero.ctaPrimary": { en: "Start a Project", bn: "প্রজেক্ট শুরু করুন" },
  "hero.ctaSecondary": { en: "Explore Courses", bn: "কোর্স দেখুন" },
  "hero.ctaWork": { en: "See Our Work", bn: "আমাদের কাজ দেখুন" },
  "section.services": { en: "Services", bn: "আমাদের সার্ভিসসমূহ" },
  "section.work": { en: "Selected Work", bn: "নির্বাচিত প্রজেক্টসমূহ" },
  "section.courses": { en: "Courses & Batches", bn: "কোর্স ও ব্যাচ প্রোগ্রাম" },
  "section.pricing": { en: "Transparent Pricing", bn: "স্বচ্ছ প্যাকেজ ও মূল্য" },
  "section.about": { en: "About Us", bn: "আমাদের সম্পর্কে" },
  "section.team": { en: "Meet the Team", bn: "আমাদের টিম" },
  "section.faq": { en: "Frequently Asked Questions", bn: "সাধারণ জিজ্ঞাসাসমূহ" },
  "section.contact": { en: "Get in Touch", bn: "যোগাযোগ করুন" },
  "contact.send": { en: "Send Message →", bn: "বার্তা পাঠান →" },
  "contact.sending": { en: "Sending…", bn: "পাঠানো হচ্ছে…" },
  "footer.rights": { en: "All rights reserved.", bn: "সর্বস্বত্ব সংরক্ষিত।" },

  // Auth / Portal Login
  "auth.kicker": { en: "Workspace Portal · Secure Access", bn: "ওয়ার্কস্পেস পোর্টাল · নিরাপদ অ্যাক্সেস" },
  "auth.heroTitleA": { en: "Your complete", bn: "আপনার সম্পূর্ণ" },
  "auth.heroTitleEm": { en: "agency & client", bn: "এজেন্সি ও ক্লায়েন্ট" },
  "auth.heroTitleB": { en: "command center.", bn: "কমান্ড সেন্টার।" },
  "auth.heroDesc": {
    en: "Collaborate with engineers, track live milestones, manage tasks & time logs, view invoices, and print receipts in one unified workspace.",
    bn: "ইঞ্জিনিয়ারদের সাথে কাজ করুন, লাইভ প্রজেক্টের অগ্রগতি দেখুন, টাস্ক ও ইনভয়েস পরিচালনা করুন এবং এক জায়গা থেকেই সব আপডেট পান।",
  },
  "auth.feat1Title": { en: "Live Project Tracking", bn: "লাইভ প্রজেক্ট ট্র্যাকিং" },
  "auth.feat1Sub": {
    en: "Milestones, deliverables, files & team tasks updated in real time.",
    bn: "মাইলস্টোন, ডেলিভারেবল, ফাইল ও টিম টাস্কের রিয়েল-টাইম আপডেট।",
  },
  "auth.feat2Title": { en: "Billing & Printable Invoices", bn: "বিলিং ও প্রিন্টেবল ইনভয়েস" },
  "auth.feat2Sub": {
    en: "Transparent payment tracking with one-click printable receipts.",
    bn: "স্বচ্ছ পেমেন্ট হিসাব এবং এক ক্লিকেই প্রিন্ট করার উপযোগী রসিদ।",
  },
  "auth.feat3Title": { en: "Role-Based Security", bn: "রোল-ভিত্তিক নিরাপত্তা" },
  "auth.feat3Sub": {
    en: "Dedicated workspaces for admins, developers, designers & clients.",
    bn: "অ্যাডমিন, ডেভেলপার, ডিজাইনার, স্টুডেন্ট ও ক্লায়েন্টদের জন্য আলাদা নিরাপদ ওয়ার্কস্পেস।",
  },
  "auth.badge": { en: "PORTAL SIGN IN", bn: "পোর্টাল লগইন" },
  "auth.welcome": { en: "Welcome back", bn: "স্বাগতম" },
  "auth.subtitle": {
    en: "Sign in with your team, student, or client account to access your dashboard.",
    bn: "ড্যাশবোর্ডে প্রবেশ করতে আপনার টিম, স্টুডেন্ট বা ক্লায়েন্ট অ্যাকাউন্ট দিয়ে লগইন করুন।",
  },
  "auth.identifier": { en: "Email or username", bn: "ইমেইল অথবা ইউজারনেম" },
  "auth.password": { en: "Password", bn: "পাসওয়ার্ড" },
  "auth.passwordPh": { en: "Enter your password", bn: "আপনার পাসওয়ার্ড লিখুন" },
  "auth.show": { en: "Show", bn: "দেখুন" },
  "auth.hide": { en: "Hide", bn: "লুকান" },
  "auth.signIn": { en: "Sign in to Workspace →", bn: "ওয়ার্কস্পেসে লগইন করুন →" },
  "auth.signingIn": { en: "Signing in…", bn: "লগইন হচ্ছে…" },
  "auth.registration": { en: "Registration", bn: "নতুন অ্যাকাউন্ট" },
  "auth.adminNote": {
    en: "Super Admin access is managed securely via the database.",
    bn: "সুপার অ্যাডমিন অ্যাক্সেস সরাসরি ডাটাবেজ থেকে সুরক্ষিতভাবে নিয়ন্ত্রিত।",
  },

  // Portal Navigation (Admin & Client)
  "portal.agencyAdmin": { en: "Agency Admin", bn: "এজেন্সি অ্যাডমিন" },
  "portal.clientPortal": { en: "Client Portal", bn: "ক্লায়েন্ট পোর্টাল" },
  "portal.studentPortal": { en: "Student Portal", bn: "স্টুডেন্ট পোর্টাল" },
  "portal.clientAccount": { en: "Client Account", bn: "ক্লায়েন্ট অ্যাকাউন্ট" },
  "portal.logout": { en: "Logout", bn: "লগআউট" },
  "portal.searchPlaceholder": {
    en: "Quick search projects, tasks, invoices…",
    bn: "প্রজেক্ট, টাস্ক বা ইনভয়েস খুঁজুন…",
  },
  "portal.noMatches": { en: "No matches found.", bn: "কোনো ফলাফল পাওয়া যায়নি।" },
  "portal.notifications": { en: "Notifications", bn: "নোটিফিকেশন" },
  "portal.notifAutoDelete": { en: "Auto-deletes after 30 days", bn: "৩০ দিন পর স্বয়ংক্রিয়ভাবে মুছে যায়" },
  "portal.allRead": { en: "All Read", bn: "সব পড়া হয়েছে" },
  "portal.noNotifs": { en: "No notifications.", bn: "কোনো নোটিফিকেশন নেই।" },

  // Sidebar Groups
  "grp.Main": { en: "Main", bn: "প্রধান" },
  "grp.Student": { en: "Student", bn: "স্টুডেন্ট" },
  "grp.Team": { en: "Team", bn: "টিম" },
  "grp.Clients & Projects": { en: "Clients & Projects", bn: "ক্লায়েন্ট ও প্রজেক্ট" },
  "grp.Finance": { en: "Finance", bn: "আর্থিক হিসাব" },
  "grp.Communication": { en: "Communication", bn: "যোগাযোগ" },
  "grp.Admin": { en: "Admin", bn: "অ্যাডমিন" },

  // Sidebar Items
  "menu.dashboard": { en: "Dashboard", bn: "ড্যাশবোর্ড" },
  "menu.overview": { en: "Dashboard", bn: "ড্যাশবোর্ড" },
  "menu.courses": { en: "Course", bn: "কোর্সসমূহ" },
  "menu.student-orders": { en: "Order", bn: "কোর্স অর্ডার" },
  "menu.student-profiles": { en: "Student Profile", bn: "স্টুডেন্ট প্রোফাইল" },
  "menu.profile-requests": { en: "Public Profiles", bn: "পাবলিক প্রোফাইল" },
  "menu.members": { en: "Team Members", bn: "টিম মেম্বার" },
  "menu.public-page": { en: "My Public Page", bn: "আমার পাবলিক পেজ" },
  "menu.recruitment": { en: "Recruitment", bn: "নিয়োগ আবেদন" },
  "menu.notices": { en: "Notice Board", bn: "নোটিশ বোর্ড" },
  "menu.clients": { en: "Clients", bn: "ক্লায়েন্টসমূহ" },
  "menu.projects": { en: "Projects", bn: "প্রজেক্টসমূহ" },
  "menu.clientProjects": { en: "My Projects", bn: "আমার প্রজেক্ট" },
  "menu.tasks": { en: "Tasks", bn: "টাস্ক" },
  "menu.orders": { en: "Orders", bn: "অর্ডারসমূহ" },
  "menu.order": { en: "Order", bn: "অর্ডার করুন" },
  "menu.ai": { en: "AI", bn: "এআই" },
  "menu.files": { en: "Files & Documents", bn: "ফাইল ও ডকুমেন্ট" },
  "menu.finance": { en: "Finance & Invoices", bn: "হিসাব ও ইনভয়েস" },
  "menu.billing": { en: "Payments & Invoices", bn: "পেমেন্ট ও ইনভয়েস" },
  "menu.messages": { en: "Messages", bn: "মেসেজ" },
  "menu.tickets": { en: "Support Tickets", bn: "সাপোর্ট টিকিট" },
  "menu.inbox": { en: "Contact Inbox", bn: "কন্টাক্ট ইনবক্স" },
  "menu.reports": { en: "Reports & Logs", bn: "রিপোর্ট ও লগ" },
  "menu.roles": { en: "Roles & Permissions", bn: "রোল ও পারমিশন" },
  "menu.content": { en: "Website Content", bn: "ওয়েবসাইট কনটেন্ট" },
  "menu.settings": { en: "Website Settings", bn: "ওয়েবসাইট সেটিংস" },
  "menu.client-settings": { en: "Settings", bn: "সেটিংস" },
  "menu.profile": { en: "My Profile", bn: "আমার প্রোফাইল" },
  "menu.clientProfile": { en: "Profile", bn: "প্রোফাইল" },

  // Common Actions
  "act.delete": { en: "Delete", bn: "মুছুন" },
  "act.confirmDelete": { en: "Confirm Delete", bn: "নিশ্চিত করুন" },
  "act.cancel": { en: "Cancel", bn: "বাতিল" },
  "act.save": { en: "Save", bn: "সংরক্ষণ করুন" },
  "act.reset": { en: "Reset", bn: "রিসেট" },
  "act.confirmReset": { en: "Confirm Reset", bn: "রিসেট নিশ্চিত করুন" },
  "act.details": { en: "Details", bn: "বিস্তারিত" },
};

type LangCtxValue = {
  lang: Lang;
  setLang: (next: Lang) => void;
  toggleLang: () => void;
  t: (key: string, fallback?: string) => string;
};

const LangContext = createContext<LangCtxValue>({
  lang: "en",
  setLang: () => {},
  toggleLang: () => {},
  t: (key, fallback) => fallback ?? DICT[key]?.en ?? key,
});

function readInitialLang(): Lang {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "bn" || saved === "en") return saved;
  } catch {
    // ignore storage restriction
  }
  return "en";
}

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(readInitialLang);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dataset.lang = lang;
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // ignore
    }
  }, [lang]);

  const setLang = (next: Lang) => setLangState(next);
  const toggleLang = () => setLangState((prev) => (prev === "en" ? "bn" : "en"));
  const t = (key: string, fallback?: string) => {
    const entry = DICT[key];
    if (entry) return entry[lang];
    return fallback ?? key;
  };

  return (
    <LangContext.Provider value={{ lang, setLang, toggleLang, t }}>
      {children}
    </LangContext.Provider>
  );
}

export function useLang() {
  return useContext(LangContext);
}

export function LangToggle({ compact = false }: { compact?: boolean }) {
  const { lang, setLang } = useLang();
  return (
    <div
      className="lang-switch"
      role="group"
      aria-label="Language switcher"
      style={compact ? { padding: "2px" } : undefined}
    >
      <button
        type="button"
        className={`lang-opt ${lang === "en" ? "on" : ""}`}
        onClick={() => setLang("en")}
        aria-pressed={lang === "en"}
      >
        EN
      </button>
      <button
        type="button"
        className={`lang-opt ${lang === "bn" ? "on" : ""}`}
        onClick={() => setLang("bn")}
        aria-pressed={lang === "bn"}
      >
        বাংলা
      </button>
    </div>
  );
}
