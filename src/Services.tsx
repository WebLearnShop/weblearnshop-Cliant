import { useEffect, useMemo, useRef, useState } from "react";
import { reducedMotion } from "./effects";
import { setPendingProjectInquiry } from "./WorkViews";

export type Svc = {
  cat: string;
  icon: string;
  title: string;
  text: string;
  points: string[];
  more?: string;
  tools?: string[];
};

export const SERVICES: Svc[] = [
  // ---- Design ----
  { cat: "Design", icon: "🎨", title: "UI/UX Design", text: "Easy-to-use, good-looking interfaces designed around your customers.", points: ["User flows & wireframes", "Clickable Figma prototypes", "Design system (colors, fonts, components)", "Mobile, tablet & desktop layouts"] },
  { cat: "Design", icon: "🖌️", title: "Web Design", text: "Custom website designs that match your brand, never a copied template.", points: ["Home, About, Services, Contact pages", "Brand colors & typography", "Modern, clean, fast-loading look", "Unlimited feedback until you are happy*"] },
  { cat: "Design", icon: "🏷️", title: "Logo & Graphic Design", text: "A strong identity for your business, online and offline.", points: ["Logo & brand kit", "Social media post & cover designs", "Banners, flyers & business cards", "Source files delivered"] },
  { cat: "Design", icon: "🧩", title: "Figma to Code", text: "We turn your finished design into a pixel-perfect working website.", points: ["HTML, CSS & React conversion", "Responsive on every screen", "Clean, well-organized code", "Animations & hover effects"] },
  // ---- Development ----
  { cat: "Development", icon: "🌐", title: "Business Websites", text: "Professional company websites that build trust and bring enquiries.", points: ["5–15 page websites", "Contact forms & WhatsApp button", "Google Maps & social links", "Basic SEO included"] },
  { cat: "Development", icon: "⚛️", title: "React & Next.js Development", text: "Fast, modern websites and web apps built with today’s best tools.", points: ["React, Next.js & TypeScript", "Server-side rendering for SEO", "Reusable components", "Tailwind CSS / custom styling"] },
  { cat: "Development", icon: "🟢", title: "Backend & API Development", text: "The secure engine behind your website or app.", points: ["Node.js, Express, Python (Django / FastAPI), PHP & Laravel", "REST APIs & authentication", "MongoDB, MySQL & PostgreSQL", "Admin panels & role permissions"] },
  { cat: "Development", icon: "🅦", title: "WordPress Development", text: "Easy-to-manage WordPress websites you can update yourself.", points: ["Custom themes & Elementor pages", "Plugin setup & customization", "Speed & security tuning", "Training on how to edit your site"] },
  { cat: "Development", icon: "🐍", title: "Python Development", text: "Python backends and smart tools for your business.", points: ["Django & FastAPI web backends", "Automation scripts & bots", "Data processing & reports", "Third-party API integration"] },
  { cat: "Development", icon: "🐘", title: "Laravel & PHP Development", text: "Reliable PHP systems for businesses that need custom features.", points: ["Custom CRM & management systems", "Laravel REST APIs", "Payment & SMS integration", "Database design & migration"] },
  { cat: "Development", icon: "🚀", title: "Landing Pages", text: "One focused page designed to turn visitors into customers.", points: ["Conversion-focused layout", "Lead & order forms", "Facebook Pixel & Google Analytics", "Delivered fast"] },
  { cat: "Development", icon: "👤", title: "Portfolio & Personal Sites", text: "Show your work and yourself in the best light.", points: ["Project galleries", "Blog & resume sections", "Custom domain setup", "Looks great on phones"] },
  { cat: "Development", icon: "📊", title: "Custom Dashboards & Portals", text: "Web systems to run your own business, like the portal we use with our clients.", points: ["Client portal with progress & invoices", "Team, task & attendance systems", "Reports & charts", "Role-based access for staff"] },
  // ---- E-commerce ----
  { cat: "E-commerce", icon: "🛒", title: "Online Shop Development", text: "A complete online store, ready to take orders.", points: ["Product pages, cart & checkout", "Order & customer management", "Discount codes & coupons", "Mobile-friendly shopping"] },
  { cat: "E-commerce", icon: "💳", title: "Payment Integration", text: "Let customers pay the way they prefer.", points: ["bKash, Nagad & card gateways", "Cash on delivery option", "Secure checkout", "Automatic invoices & receipts"] },
  { cat: "E-commerce", icon: "📦", title: "Inventory & Admin Panel", text: "Manage your whole shop from one simple dashboard.", points: ["Stock & product management", "Sales reports", "Staff accounts & permissions", "Order status updates"] },
  // ---- Mobile ----
  { cat: "Mobile", icon: "📱", title: "Mobile App Development", text: "Apps for Android and iOS that your customers keep on their phones.", points: ["Android & iOS apps", "Clean, simple app design", "API & database connection", "Publishing support"] },
  { cat: "Mobile", icon: "🔔", title: "App Features & Integration", text: "Add the features your users expect.", points: ["User login & profiles", "Push notifications", "Payments & maps", "Admin web panel for your app"] },
  // ---- Marketing ----
  { cat: "Marketing", icon: "🔎", title: "SEO", text: "Get found on Google by people searching for what you sell.", points: ["Keyword research", "On-page & technical SEO", "Speed & Core Web Vitals", "Monthly ranking reports"] },
  { cat: "Marketing", icon: "📣", title: "Digital Marketing", text: "Bring the right customers to your website.", points: ["Facebook & Instagram ads", "Google Ads", "Email campaigns", "Analytics & conversion tracking"] },
  { cat: "Marketing", icon: "📱", title: "Social Media Management", text: "Stay active and professional on social media.", points: ["Content calendar", "Post & story designs", "Page setup & optimization", "Monthly performance report"] },
  { cat: "Marketing", icon: "✍️", title: "Content & Copywriting", text: "Words that explain what you do and make people act.", points: ["Website copy", "Blog articles", "Product descriptions", "Bangla & English content"] },
  // ---- Support & Security ----
  { cat: "Support & Security", icon: "🛠️", title: "Website Maintenance", text: "We keep your site updated, fast and running smoothly.", points: ["Content & plugin updates", "Bug fixes", "Monthly health check", "Priority support"] },
  { cat: "Support & Security", icon: "☁️", title: "Hosting, Domain & Deployment", text: "We take care of the technical setup so you do not have to.", points: ["Domain & hosting setup", "Vercel, VPS & cPanel deployment", "Business email setup", "SSL certificate (HTTPS)"] },
  { cat: "Support & Security", icon: "🔐", title: "Security & Backup", text: "Protect your website and your customers’ data.", points: ["Security review & hardening", "Automatic backups", "Malware cleanup", "Safe login & permissions"] },
  { cat: "Support & Security", icon: "⚡", title: "Speed Optimization", text: "A faster site means happier visitors and better Google rankings.", points: ["Image & code optimization", "Caching & CDN", "Mobile speed fixes", "Before / after report"] },
  { cat: "Support & Security", icon: "🧪", title: "QA Testing & Bug Fixing", text: "We test everything before your customers do.", points: ["Manual & device testing", "Bug reports & fixes", "Cross-browser checks", "Final launch checklist"] },
  { cat: "Support & Security", icon: "🗄️", title: "Database & DevOps", text: "Reliable data and smooth deployments.", points: ["Database design & tuning", "Migration & cleanup", "CI/CD & automatic deployment", "Monitoring & alerts"] },
  // ---- Extras ----
  { cat: "Extras", icon: "🎬", title: "Video Editing & Animation", text: "Videos and motion graphics for your brand.", points: ["Promo & social media videos", "Logo & text animation", "Product videos", "Subtitles in Bangla & English"] },
  { cat: "Extras", icon: "⌨️", title: "Data Entry & Support", text: "Reliable help with product uploads and daily data work.", points: ["Product upload & editing", "Spreadsheet & database entry", "Content updates", "Fast, accurate work"] },
  { cat: "Extras", icon: "🤝", title: "Client Management & Consulting", text: "Not sure what you need? We guide you from idea to launch.", points: ["Free first consultation", "Project planning & quote", "One manager for your project", "Regular progress updates"] },
];

const STEPS: [string, string, string][] = [
  ["💬", "Discuss", "You tell us your idea, goals and budget. The first talk is free."],
  ["📝", "Plan & quote", "We send a clear plan, timeline and price, with milestones."],
  ["🎨", "Design", "You see the design first and give feedback before we build."],
  ["💻", "Build & test", "We develop, test on all devices and share progress in your client portal."],
  ["🚀", "Launch & support", "We go live together, then keep helping with updates and fixes."],
];

const TECH: [string, string, string[]][] = [
  ["🖥️", "Frontend", ["HTML5", "CSS3", "JavaScript", "TypeScript", "React", "Next.js", "Tailwind CSS"]],
  ["⚙️", "Backend", ["Node.js", "Express", "Python", "Django", "FastAPI", "PHP", "Laravel"]],
  ["🗄️", "CMS & Database", ["WordPress", "MongoDB", "MySQL", "PostgreSQL"]],
  ["🧰", "Design & Tools", ["Figma", "Git & GitHub", "Vercel", "REST APIs"]],
];

const MORE: Record<string, string> = {
  "UI/UX Design": "We start by understanding who uses your website and what they need to do. Then we design the screens in Figma so you can click through and approve everything before any code is written.",
  "Web Design": "Every page is designed for your business, using your brand colors and tone. You review the design first, so there are no surprises when development begins.",
  "Logo & Graphic Design": "We create a logo and a simple brand kit, then extend it to social media posts, banners and print materials so your business looks consistent everywhere.",
  "Figma to Code": "Already have a design? We convert it into clean HTML, CSS and React that matches the design closely and works on phones, tablets and desktops.",
  "Business Websites": "A clear, professional website that explains what you do, shows your work and makes it easy for customers to contact you by form, phone or WhatsApp.",
  "React & Next.js Development": "We build fast, interactive websites and web apps with React and Next.js, using TypeScript for fewer bugs and server-side rendering so Google can read your pages.",
  "Backend & API Development": "We build the server side: databases, user login, permissions and APIs that your website or mobile app talks to, designed to be secure and easy to extend.",
  "WordPress Development": "If you want to update content yourself, WordPress is a great choice. We build the site, set it up for speed and security, and show you how to manage it.",
  "Python Development": "We use Python for web backends and for tools that save time, such as automation scripts, data processing and connections between different online services.",
  "Laravel & PHP Development": "For businesses that need custom systems, we build Laravel and PHP applications with admin panels, reports, payment or SMS connections and a well-planned database.",
  "Landing Pages": "A single focused page for one offer or campaign. We keep the message simple, the design sharp and the form easy, so more visitors become customers.",
  "Portfolio & Personal Sites": "Freelancers, designers and professionals get a clean site to show projects, share a resume and be found online under their own name.",
  "Custom Dashboards & Portals": "Run your business from one place: client portals, team and task systems, invoices and reports, with different access for admins, staff and clients.",
  "Online Shop Development": "A complete store with product pages, cart, checkout and order management, designed so shopping on a phone is just as easy as on a computer.",
  "Payment Integration": "We connect the payment methods your customers use, including mobile wallets, cards and cash on delivery, with a secure checkout and automatic receipts.",
  "Inventory & Admin Panel": "Add products, track stock, see orders and sales reports and give staff limited access, all from one simple admin dashboard.",
  "Mobile App Development": "We design and build Android and iOS apps with a clean interface and a backend, and help you prepare and publish them to the app stores.",
  "App Features & Integration": "Need login, notifications, maps or payments in your app? We add the features and an admin web panel so you can manage content and users.",
  "SEO": "We research what your customers search for, fix technical issues and improve your pages so you appear higher on Google. You get a simple monthly report.",
  "Digital Marketing": "We plan and run Facebook, Instagram and Google ads and set up tracking, so you can see exactly how many enquiries and sales your money brings.",
  "Social Media Management": "Regular, professional posting without the effort: a content plan, designed posts and stories, a tidy page and a monthly summary of how it performed.",
  "Content & Copywriting": "Clear, persuasive text in Bangla or English for your website, products and blog, written to explain your value and encourage people to contact you.",
  "Website Maintenance": "After launch, websites need care. We keep everything updated, fix problems quickly and check your site every month so it stays fast and safe.",
  "Hosting, Domain & Deployment": "We handle the technical setup: buying and connecting your domain, hosting, business email and HTTPS, and deploying your site so it is live and reliable.",
  "Security & Backup": "We review your site for weak points, strengthen logins and permissions, set up regular backups and clean up if something goes wrong.",
  "Speed Optimization": "Slow sites lose visitors. We compress images, clean up code, add caching and test on mobile, then show you the speed before and after.",
  "QA Testing & Bug Fixing": "Before launch we test every page, form and feature on different phones and browsers, report issues clearly and fix them until the checklist is complete.",
  "Database & DevOps": "We design and tune databases, move data safely and set up automatic deployment and monitoring so updates go live smoothly and problems are caught early.",
  "Video Editing & Animation": "Short promo videos, product videos and animated logos for your website and social media, with subtitles in Bangla or English if you need them.",
  "Data Entry & Support": "We help with the repetitive work: uploading products, entering data into spreadsheets and databases, and keeping your content accurate and up to date.",
  "Client Management & Consulting": "Not sure where to start? We talk through your idea, suggest the best approach and give you one manager who keeps you informed until launch.",
};

const DEV = "https://cdn.jsdelivr.net/gh/devicons/devicon/icons";
const SI = "https://cdn.simpleicons.org";

export const TECH_LOGO: Record<string, { logo?: string; emoji?: string }> = {
  HTML5: { logo: `${DEV}/html5/html5-original.svg` }, CSS3: { logo: `${DEV}/css3/css3-original.svg` },
  JavaScript: { logo: `${DEV}/javascript/javascript-original.svg` }, TypeScript: { logo: `${DEV}/typescript/typescript-original.svg` },
  React: { logo: `${DEV}/react/react-original.svg` }, "Next.js": { logo: `${DEV}/nextjs/nextjs-original.svg` },
  "Tailwind CSS": { logo: `${DEV}/tailwindcss/tailwindcss-original.svg` }, "Node.js": { logo: `${DEV}/nodejs/nodejs-original.svg` },
  Express: { logo: `${DEV}/express/express-original.svg` }, Python: { logo: `${DEV}/python/python-original.svg` },
  Django: { logo: `${DEV}/django/django-plain.svg` }, FastAPI: { logo: `${DEV}/fastapi/fastapi-original.svg` },
  PHP: { logo: `${DEV}/php/php-original.svg` }, Laravel: { logo: `${DEV}/laravel/laravel-original.svg` },
  WordPress: { logo: `${DEV}/wordpress/wordpress-plain.svg` }, MongoDB: { logo: `${DEV}/mongodb/mongodb-original.svg` },
  MySQL: { logo: `${DEV}/mysql/mysql-original.svg` }, PostgreSQL: { logo: `${DEV}/postgresql/postgresql-original.svg` },
  Figma: { logo: `${DEV}/figma/figma-original.svg` }, "Git & GitHub": { logo: `${DEV}/git/git-original.svg` },
  Vercel: { logo: `${DEV}/vercel/vercel-original.svg` }, Android: { logo: `${DEV}/android/android-original.svg` },
  iOS: { logo: `${DEV}/apple/apple-original.svg` }, "Google Analytics": { logo: `${SI}/googleanalytics` },
  "Search Console": { logo: `${SI}/googlesearchconsole` }, "Meta Ads": { logo: `${SI}/meta` }, "Google Ads": { logo: `${SI}/googleads` },
  "REST APIs": { emoji: "🔌" }, Prototyping: { emoji: "🧪" }, "Design systems": { emoji: "🎛️" }, "Payment gateways": { emoji: "💳" },
  "SSL / HTTPS": { emoji: "🔒" }, "Automatic backups": { emoji: "💾" }, Spreadsheets: { emoji: "📊" }, Databases: { emoji: "🗄️" }, "Our client portal": { emoji: "🧭" },
};

function Logo({ name, i = 0 }: { name: string; i?: number }) {
  const t = TECH_LOGO[name] ?? {};
  const [bad, setBad] = useState(false);
  return (
    <div className="tl" style={{ animationDelay: `${i * 45}ms` }}>
      <div className="tl-tile">
        {t.logo && !bad ? <img src={t.logo} alt={name} loading="lazy" onError={() => setBad(true)} /> : <span>{t.emoji ?? name.slice(0, 2)}</span>}
      </div>
      <small>{name}</small>
    </div>
  );
}

function LogoPill({ name }: { name: string }) {
  const t = TECH_LOGO[name] ?? {};
  const [bad, setBad] = useState(false);
  return (
    <div className="mq-item">
      <span className="mi">
        {t.logo && !bad ? <img src={t.logo} alt="" loading="lazy" onError={() => setBad(true)} /> : <span>{t.emoji ?? name[0]}</span>}
      </span>
      {name}
    </div>
  );
}

const SVC_TOOLS: Record<string, string[]> = {
  "UI/UX Design": ["Figma", "Prototyping", "Design systems"],
  "Figma to Code": ["Figma", "HTML5", "CSS3", "JavaScript", "React", "Tailwind CSS"],
  "Business Websites": ["HTML5", "CSS3", "JavaScript", "React", "Next.js", "WordPress"],
  "React & Next.js Development": ["React", "Next.js", "TypeScript", "JavaScript", "Tailwind CSS", "Node.js", "Vercel"],
  "Backend & API Development": ["Node.js", "Express", "Python", "Django", "FastAPI", "PHP", "Laravel", "MongoDB", "MySQL", "PostgreSQL", "REST APIs"],
  "WordPress Development": ["WordPress", "PHP", "HTML5", "CSS3", "JavaScript", "MySQL"],
  "Python Development": ["Python", "Django", "FastAPI", "PostgreSQL", "MongoDB", "REST APIs"],
  "Laravel & PHP Development": ["Laravel", "PHP", "MySQL", "REST APIs", "HTML5", "CSS3"],
  "Landing Pages": ["HTML5", "CSS3", "JavaScript", "React", "Tailwind CSS", "Google Analytics"],
  "Custom Dashboards & Portals": ["React", "TypeScript", "Node.js", "MongoDB", "REST APIs"],
  "Online Shop Development": ["React", "Next.js", "WordPress", "Node.js", "MongoDB", "Payment gateways"],
  "Mobile App Development": ["Android", "iOS", "REST APIs", "Node.js", "Figma"],
  SEO: ["Google Analytics", "Search Console"],
  "Digital Marketing": ["Meta Ads", "Google Ads", "Google Analytics"],
  "Hosting, Domain & Deployment": ["Vercel", "Git & GitHub", "SSL / HTTPS"],
  "Database & DevOps": ["PostgreSQL", "MongoDB", "MySQL", "Git & GitHub", "Vercel"],
};

const CAT_INFO: Record<string, { best: string[]; tools: string[] }> = {
  Design: { best: ["New businesses building their first brand", "Websites that look outdated", "Teams that want a clear design before development"], tools: ["Figma", "Prototyping", "Design systems"] },
  Development: { best: ["Companies that need a professional website", "Startups building a web product", "Businesses that need custom features"], tools: ["HTML5", "CSS3", "JavaScript", "TypeScript", "React", "Next.js", "Node.js", "Python", "PHP", "Laravel", "WordPress"] },
  "E-commerce": { best: ["Shops that want to sell online", "Facebook sellers moving to their own website", "Stores that need order and stock tracking"], tools: ["React", "Next.js", "WordPress", "Node.js", "MongoDB", "Payment gateways"] },
  Mobile: { best: ["Businesses that want an app for their customers", "Startups with a mobile-first idea", "Services that need push notifications"], tools: ["Android", "iOS", "REST APIs", "Node.js", "Figma"] },
  Marketing: { best: ["New websites that need visitors", "Businesses that want more enquiries", "Brands that need a steady online presence"], tools: ["Google Analytics", "Search Console", "Meta Ads", "Google Ads"] },
  "Support & Security": { best: ["Websites that are already live", "Owners without a technical team", "Sites that are slow, hacked or buggy"], tools: ["Vercel", "Git & GitHub", "SSL / HTTPS", "Automatic backups", "PostgreSQL", "MongoDB"] },
  Extras: { best: ["Busy owners who need extra hands", "Brands that need video content", "Anyone unsure where to start"], tools: ["Spreadsheets", "Databases", "Our client portal"] },
};

function CategoryIllustration({ cat }: { cat: string }) {
  return (
    <svg className="smod-illu" viewBox="0 0 320 220" width="100%" aria-hidden="true">
      <rect x="12" y="14" width="296" height="192" rx="16" fill="var(--card)" stroke="var(--line)" strokeWidth="2" />
      <rect x="12" y="14" width="296" height="32" rx="16" fill="var(--bg2)" />
      <circle cx="32" cy="30" r="4.5" fill="var(--ac)" />
      <circle cx="48" cy="30" r="4.5" fill="var(--ac2)" opacity="0.7" />
      <circle cx="64" cy="30" r="4.5" fill="var(--ac3)" opacity="0.6" />
      {cat === "Design" && (
        <>
          <rect x="34" y="64" width="110" height="116" rx="10" fill="color-mix(in srgb, var(--ac) 14%, transparent)" stroke="var(--ac)" strokeWidth="1.5" />
          <circle cx="89" cy="106" r="24" fill="var(--ac)" opacity="0.75" />
          <rect x="164" y="68" width="120" height="18" rx="6" fill="var(--ac2)" opacity="0.85" />
          <rect x="164" y="98" width="100" height="12" rx="5" fill="var(--line)" />
          <rect x="164" y="120" width="115" height="12" rx="5" fill="var(--line)" />
          <rect x="164" y="148" width="76" height="26" rx="8" fill="var(--ac)" />
        </>
      )}
      {cat === "Development" && (
        <>
          <rect x="30" y="62" width="260" height="122" rx="10" fill="var(--bg2)" stroke="var(--line)" />
          <path d="M56 105 L40 120 L56 135 M102 105 L118 120 L102 135 M84 98 L74 142" stroke="var(--ac2)" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="144" y="88" width="120" height="12" rx="5" fill="var(--ac)" opacity="0.8" />
          <rect x="144" y="112" width="94" height="10" rx="5" fill="var(--line)" />
          <rect x="144" y="134" width="110" height="10" rx="5" fill="var(--line)" />
          <rect x="144" y="156" width="66" height="10" rx="5" fill="var(--ac2)" opacity="0.5" />
        </>
      )}
      {cat === "E-commerce" && (
        <>
          <path d="M50 76 H76 L92 146 H220 L238 92 H84" fill="none" stroke="var(--ac)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="106" cy="170" r="11" fill="var(--ac2)" />
          <circle cx="204" cy="170" r="11" fill="var(--ac2)" />
          <rect x="112" y="106" width="84" height="24" rx="6" fill="color-mix(in srgb, var(--ac) 18%, transparent)" />
        </>
      )}
      {cat === "Mobile" && (
        <>
          <rect x="115" y="54" width="90" height="142" rx="16" fill="var(--bg2)" stroke="var(--ac)" strokeWidth="2.5" />
          <rect x="142" y="62" width="36" height="5" rx="2.5" fill="var(--mut)" />
          <rect x="128" y="80" width="64" height="44" rx="8" fill="var(--ac2)" opacity="0.8" />
          <rect x="128" y="134" width="64" height="12" rx="4" fill="var(--line)" />
          <rect x="128" y="154" width="46" height="12" rx="4" fill="var(--line)" />
        </>
      )}
      {cat === "Marketing" && (
        <>
          <rect x="48" y="136" width="32" height="44" rx="6" fill="var(--line)" />
          <rect x="98" y="112" width="32" height="68" rx="6" fill="var(--ac)" opacity="0.6" />
          <rect x="148" y="88" width="32" height="92" rx="6" fill="var(--ac)" opacity="0.8" />
          <rect x="198" y="64" width="32" height="116" rx="6" fill="var(--ac2)" />
          <path d="M56 122 L114 96 L164 74 L214 54" fill="none" stroke="var(--fg)" strokeWidth="3" strokeLinecap="round" />
        </>
      )}
      {cat === "Support & Security" && (
        <>
          <path d="M160 58 L224 82 V124 C224 156 196 178 160 190 C124 178 96 156 96 124 V82 Z" fill="color-mix(in srgb, var(--ac) 16%, transparent)" stroke="var(--ac)" strokeWidth="3" />
          <path d="M138 124 L154 140 L186 106" fill="none" stroke="var(--ac2)" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {cat === "Extras" && (
        <>
          <rect x="76" y="86" width="168" height="92" rx="12" fill="color-mix(in srgb, var(--ac) 16%, transparent)" stroke="var(--ac)" strokeWidth="2.5" />
          <path d="M132 86 V68 H188 V86" fill="none" stroke="var(--ac)" strokeWidth="3" />
          <rect x="76" y="116" width="168" height="12" fill="var(--ac2)" opacity="0.45" />
          <rect x="146" y="112" width="28" height="22" rx="5" fill="var(--ac)" />
        </>
      )}
    </svg>
  );
}

type ModalState = {
  index: number;
  rect: DOMRect | null;
};

function ServiceModal({
  list,
  state,
  onClose,
  onSelect,
}: {
  list: Svc[];
  state: ModalState;
  onClose: () => void;
  onSelect: (index: number) => void;
}) {
  const svc = list[state.index];
  const [open, setOpen] = useState(false);

  const initialClip = useMemo(() => {
    if (!state.rect || reducedMotion()) return "inset(0px 0px 0px 0px round 0px)";
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const top = Math.max(0, state.rect.top);
    const right = Math.max(0, vw - state.rect.right);
    const bottom = Math.max(0, vh - state.rect.bottom);
    const left = Math.max(0, state.rect.left);
    return `inset(${top}px ${right}px ${bottom}px ${left}px round 16px)`;
  }, [state.rect]);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const raf = requestAnimationFrame(() => setOpen(true));

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") triggerClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(raf);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  const triggerClose = () => {
    if (reducedMotion()) {
      onClose();
      return;
    }
    setOpen(false);
    window.setTimeout(onClose, 200);
  };

  if (!svc) return null;

  const catInfo = CAT_INFO[svc.cat] ?? { best: ["Businesses looking for reliable web solutions"], tools: ["React", "TypeScript", "Node.js"] };
  const tools = svc.tools?.length ? svc.tools : SVC_TOOLS[svc.title] ?? catInfo.tools;
  const desc = svc.more?.trim() || MORE[svc.title] || svc.text;
  const moreInCat = list
    .map((item, idx) => ({ item, idx }))
    .filter((x) => x.item.cat === svc.cat && x.idx !== state.index)
    .slice(0, 6);

  const requestQuote = () => {
    setPendingProjectInquiry(`Hi, I am interested in: ${svc.title}.\n\nProject details: `);
    triggerClose();
    window.setTimeout(() => {
      window.location.hash = "#/contact";
    }, 150);
  };

  return (
    <div className="smod-wrap" role="dialog" aria-modal="true" aria-label={svc.title}>
      <div className={`smod-bg ${open ? "open" : ""}`} onClick={triggerClose} />
      <div
        className="smod-panel"
        style={{
          clipPath: open ? "inset(0px 0px 0px 0px round 0px)" : initialClip,
          opacity: open ? 1 : 0.85,
        }}
      >
        <button type="button" className="smod-close" onClick={triggerClose} aria-label="Close service details">
          ✕
        </button>

        <div className="smod-hero">
          <div className="smod-orb o1" />
          <div className="smod-orb o2" />
          <div className="wrap smod-hero-grid">
            <div>
              <div className="muted small" style={{ marginBottom: 10 }}>
                Services › {svc.cat}
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 14 }}>
                <div className="svc-ic" style={{ width: 54, height: 54, fontSize: "1.6rem" }} aria-hidden="true">
                  {svc.icon}
                </div>
                <h2 style={{ fontSize: "clamp(1.6rem, 3vw, 2.35rem)" }}>{svc.title}</h2>
              </div>
              <p style={{ fontSize: "1.06rem", color: "var(--mut)", margin: 0 }}>{svc.text}</p>
              <div className="smod-pills">
                <span>📦 {svc.points.length} things included</span>
                <span>💬 Free first talk</span>
                <span>🧾 Clear, custom quote</span>
              </div>
            </div>
            <div>
              <CategoryIllustration cat={svc.cat} />
            </div>
          </div>
        </div>

        <div className="wrap smod-body">
          <div style={{ display: "grid", gap: 28 }}>
            <div>
              <h3 style={{ marginBottom: 10 }}>Overview</h3>
              <p style={{ margin: 0, color: "var(--mut)" }}>{desc}</p>
            </div>

            <div>
              <h3 style={{ marginBottom: 12 }}>What&apos;s included</h3>
              <div className="smod-checks">
                {svc.points.map((pt, i) => (
                  <div key={i} className="smod-check">
                    ✔ {pt}
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 style={{ marginBottom: 12 }}>Best for</h3>
              <ul className="ab-points" style={{ margin: 0 }}>
                {catInfo.best.map((b, i) => (
                  <li key={i}>{b}</li>
                ))}
              </ul>
            </div>

            <div>
              <h3 style={{ marginBottom: 12 }}>Tools &amp; technologies</h3>
              <div className="tg-logos">
                {tools.map((t, i) => (
                  <Logo key={t} name={t} i={i} />
                ))}
              </div>
            </div>

            <div>
              <h3 style={{ marginBottom: 12 }}>How it works</h3>
              <div className="smod-steps">
                {STEPS.map(([ic, title, txt], i) => (
                  <div key={title} className="smod-step">
                    <span style={{ fontSize: "1.3rem" }} aria-hidden="true">
                      {ic}
                    </span>
                    <div>
                      <strong>
                        {i + 1}. {title}
                      </strong>
                      <div className="muted small">{txt}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <p className="muted small" style={{ margin: 0 }}>
              Price and timeline depend on your needs. Tell us your idea and we will send a clear quote.
            </p>
          </div>

          <aside className="smod-aside">
            <div className="card" style={{ display: "grid", gap: 12 }}>
              <h3>Ready to start?</h3>
              <p className="muted small" style={{ margin: 0 }}>
                Tell us your idea. We reply with a clear plan and a quote.
              </p>
              <button type="button" className="btn" onClick={requestQuote}>
                Get a free quote
              </button>
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  type="button"
                  className="btn ghost sm"
                  style={{ flex: 1 }}
                  disabled={state.index <= 0}
                  onClick={() => onSelect(state.index - 1)}
                >
                  ‹ Previous
                </button>
                <button
                  type="button"
                  className="btn ghost sm"
                  style={{ flex: 1 }}
                  disabled={state.index >= list.length - 1}
                  onClick={() => onSelect(state.index + 1)}
                >
                  Next ›
                </button>
              </div>
            </div>

            {moreInCat.length > 0 && (
              <div className="card" style={{ display: "grid", gap: 10 }}>
                <h4>More in {svc.cat}</h4>
                <div style={{ display: "grid", gap: 6 }}>
                  {moreInCat.map(({ item, idx }) => (
                    <button
                      key={item.title}
                      type="button"
                      className="btn ghost sm"
                      style={{ justifyContent: "flex-start", textAlign: "left" }}
                      onClick={() => onSelect(idx)}
                    >
                      <span>{item.icon}</span>
                      <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{item.title}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}

export default function Services({ services }: { services?: Svc[] }) {
  const list = services?.length ? services : SERVICES;
  const [cat, setCat] = useState("All");
  const trackRef = useRef<HTMLDivElement>(null);
  const [scrollPct, setScrollPct] = useState(0);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);
  const [paused, setPaused] = useState(false);
  const touchResumeRef = useRef<number | null>(null);
  const [modal, setModal] = useState<ModalState | null>(null);

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of list) {
      counts.set(s.cat, (counts.get(s.cat) ?? 0) + 1);
    }
    return Array.from(counts.entries());
  }, [list]);

  const filtered = useMemo(() => (cat === "All" ? list : list.filter((s) => s.cat === cat)), [list, cat]);

  const syncScroll = () => {
    const el = trackRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    if (max <= 2) {
      setScrollPct(100);
      setAtStart(true);
      setAtEnd(true);
      return;
    }
    const left = el.scrollLeft;
    setScrollPct(Math.min(100, Math.max(0, (left / max) * 100)));
    setAtStart(left <= 4);
    setAtEnd(left >= max - 4);
  };

  useEffect(() => {
    const el = trackRef.current;
    if (el) el.scrollLeft = 0;
    syncScroll();
  }, [cat, filtered.length]);

  useEffect(() => {
    if (paused || modal || reducedMotion()) return;
    let rafId = 0;
    let lastTs = 0;
    let floatPos = trackRef.current?.scrollLeft ?? 0;

    const tick = (ts: number) => {
      const el = trackRef.current;
      if (el) {
        const max = el.scrollWidth - el.clientWidth;
        if (max > 4) {
          if (lastTs > 0) {
            const dt = Math.min(0.05, (ts - lastTs) / 1000);
            if (Math.abs(el.scrollLeft - floatPos) > 4) {
              floatPos = el.scrollLeft;
            }
            floatPos += 42 * dt;
            if (floatPos >= max - 1) {
              floatPos = 0;
            }
            el.scrollLeft = floatPos;
          }
          lastTs = ts;
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [paused, modal, filtered.length]);

  const pauseBriefly = (ms: number) => {
    setPaused(true);
    if (touchResumeRef.current) window.clearTimeout(touchResumeRef.current);
    touchResumeRef.current = window.setTimeout(() => setPaused(false), ms);
  };

  const move = (dir: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    pauseBriefly(2400);
    const card = el.querySelector<HTMLElement>(".card.svc");
    const step = card ? card.offsetWidth + 14 : el.clientWidth * 0.7;
    el.scrollBy({ left: dir * step, behavior: reducedMotion() ? "auto" : "smooth" });
  };

  const onTouch = () => {
    setPaused(true);
    if (touchResumeRef.current) window.clearTimeout(touchResumeRef.current);
  };

  const onTouchEnd = () => {
    if (touchResumeRef.current) window.clearTimeout(touchResumeRef.current);
    touchResumeRef.current = window.setTimeout(() => setPaused(false), 2200);
  };

  const row1 = useMemo(
    () => [...TECH[0][2], ...TECH[2][2]].filter((n) => !!TECH_LOGO[n]?.logo),
    []
  );
  const row2 = useMemo(
    () => [...TECH[1][2], ...TECH[3][2]].filter((n) => !!TECH_LOGO[n]?.logo),
    []
  );

  return (
    <section id="services" className="sec sec-alt">
      <div className="wrap">
        <div className="sec-head rv">
          <h2>Services we provide</h2>
          <p>Everything your business needs online — designed, built and supported by one team.</p>
        </div>

        <div className="tabs svc-tabs" role="tablist" aria-label="Service categories">
          <button type="button" className={cat === "All" ? "on" : ""} onClick={() => setCat("All")}>
            All
          </button>
          {categories.map(([name, count]) => (
            <button key={name} type="button" className={cat === name ? "on" : ""} onClick={() => setCat(name)}>
              {name} ({count})
            </button>
          ))}
        </div>

        <div
          className="svc-slider"
          onPointerEnter={(e) => {
            if (e.pointerType === "mouse") setPaused(true);
          }}
          onPointerLeave={(e) => {
            if (e.pointerType === "mouse") setPaused(false);
          }}
          onTouchStart={onTouch}
          onTouchEnd={onTouchEnd}
          onTouchCancel={onTouchEnd}
        >
          <div className="svc-bar-row">
            <div className="svc-prog" aria-hidden="true">
              <i style={{ width: `${scrollPct}%` }} />
            </div>
            <div className="svc-arrows">
              <button
                type="button"
                className="svc-arrow"
                disabled={atStart}
                aria-label="Previous services"
                onClick={() => move(-1)}
              >
                ‹
              </button>
              <button
                type="button"
                className="svc-arrow"
                disabled={atEnd}
                aria-label="Next services"
                onClick={() => move(1)}
              >
                ›
              </button>
            </div>
          </div>

          <div ref={trackRef} className="svc-track" onScroll={syncScroll}>
            {filtered.map((s, idx) => (
              <article
                key={`${s.cat}-${s.title}`}
                className="card svc"
                role="button"
                tabIndex={0}
                onClick={(e) => setModal({ index: idx, rect: e.currentTarget.getBoundingClientRect() })}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setModal({ index: idx, rect: e.currentTarget.getBoundingClientRect() });
                  }
                }}
              >
                <span className="svc-num" aria-hidden="true">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <div className="svc-top">
                  <div className="svc-ic" aria-hidden="true">
                    {s.icon}
                  </div>
                  <div className="svc-cat">{s.cat}</div>
                </div>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
                <ul>
                  {s.points.map((pt, i) => (
                    <li key={i}>{pt}</li>
                  ))}
                </ul>
                <div className="svc-more">View details →</div>
              </article>
            ))}
          </div>

          <p className="muted small" style={{ marginTop: 10 }}>
            Slide or use the arrows to see all {filtered.length} services. * Revision rounds depend on the package you choose.
          </p>
        </div>

        <div className="tech-sec rv">
          <div className="sec-head" style={{ marginBottom: 20 }}>
            <h3>Technologies we use</h3>
            <p>The tools behind every website, app and shop we build.</p>
          </div>

          <div className="mq-wrap" aria-hidden="true">
            <div className="mq-track">
              {[...row1, ...row1].map((name, i) => (
                <LogoPill key={`${name}-${i}`} name={name} />
              ))}
            </div>
          </div>
          <div className="mq-wrap" aria-hidden="true">
            <div className="mq-track rev">
              {[...row2, ...row2].map((name, i) => (
                <LogoPill key={`${name}-${i}`} name={name} />
              ))}
            </div>
          </div>

          <div className="tg-grid tg-grid-desktop">
            {TECH.map(([ic, group, names]) => (
              <div key={group} className="card">
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span aria-hidden="true">{ic}</span>
                  <h4>{group}</h4>
                </div>
                <div className="tg-logos">
                  {names.map((n, i) => (
                    <Logo key={n} name={n} i={i} />
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="tg-marquee" aria-label="Technologies we use categories">
            <div className="tg-track">
              {[0, 1].map((dup) => (
                <div key={dup} className="tg-group" aria-hidden={dup === 1 ? true : undefined}>
                  {TECH.map(([ic, group, names]) => (
                    <div key={`${dup}-${group}`} className="card tg-card">
                      <div className="tg-card-head">
                        <span className="tg-card-ic" aria-hidden="true">{ic}</span>
                        <h4>{group}</h4>
                      </div>
                      <div className="tg-logos">
                        {names.map((n, i) => (
                          <Logo key={`${dup}-${n}`} name={n} i={i} />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {modal && (
        <ServiceModal
          list={filtered}
          state={modal}
          onClose={() => setModal(null)}
          onSelect={(index) => setModal((prev) => (prev ? { ...prev, index } : null))}
        />
      )}
    </section>
  );
}
