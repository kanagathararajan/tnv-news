import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, MapPin, MessageCircle, Phone, X } from 'lucide-react';
import { BrandLogo } from '../common/BrandLogo';
import { useApp } from '../../context/AppContext';
import { ALL_NEWS_CATEGORY, ArticleCategory } from '../../styles/theme';

const FOOTER_CATEGORIES: { label: string; value: ArticleCategory }[] = [
  { label: 'Education', value: 'Education' },
  { label: 'Healthcare', value: 'Healthcare' },
  { label: 'Environment', value: 'Environment' },
  { label: 'Sports', value: 'Sports' },
  { label: 'Government Schemes', value: 'Government Schemes' },
  { label: 'Disaster & Relief', value: 'Natural Disasters' },
  { label: 'Social Welfare', value: 'Social Welfare' },
  { label: 'Community Events', value: 'Community Events' },
  { label: 'Volunteer Activities', value: 'Volunteer Activities' },
];

const CONTACT_INFO = {
  phoneDisplay: '+91 90872 93339',
  phoneHref: 'tel:+919087293339',
  whatsappHref: 'https://wa.me/919087293339',
  email: 'tamilnaduvolunteers@gmail.com',
  emailHref: 'mailto:tamilnaduvolunteers@gmail.com',
  emailComposeHref:
    'https://mail.google.com/mail/?view=cm&fs=1&to=tamilnaduvolunteers%40gmail.com',
  mapsHref:
    'https://www.google.com/maps/search/?api=1&query=14%2F15%2C%203rd%20Floor%2C%20Easwar%20Apartments%2C%20Karaneeswarar%20Koil%20Street%2C%20Saidapet%2C%20Chennai%20-%20600015',
  addressLines: [
    '14/15, 3rd Floor, Easwar Apartments,',
    'Karaneeswarar Koil Street,',
    'Saidapet,',
    'Chennai - 600015.',
  ],
} as const;

// Official social media profile URLs retrieved from https://tamilnaduvolunteers.org/
const SOCIAL_LINKS: {
  name: string;
  href: string;
  ariaLabel: string;
  icon: React.ReactNode;
}[] = [
  {
    name: 'Facebook',
    href: 'https://facebook.com/tamilnaduvolunteers',
    ariaLabel: 'Follow Tamil Nadu Volunteers on Facebook (opens in a new tab)',
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="h-[17px] w-[17px]" aria-hidden="true">
        <path d="M13.5 21v-8.2h2.76l.41-3.2H13.5V7.56c0-.93.26-1.56 1.59-1.56h1.7V3.14c-.3-.04-1.31-.13-2.49-.13-2.46 0-4.15 1.5-4.15 4.26v2.33H7.36v3.2h2.79V21h3.35Z" />
      </svg>
    ),
  },
  {
    name: 'Instagram',
    href: 'https://www.instagram.com/TamilNaduVolunteers/',
    ariaLabel: 'Follow Tamil Nadu Volunteers on Instagram (opens in a new tab)',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className="h-[17px] w-[17px]" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="0.75" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    name: 'X (Twitter)',
    href: 'https://x.com/TNVolunteersIND/',
    ariaLabel: 'Follow Tamil Nadu Volunteers on X (Twitter) (opens in a new tab)',
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="h-[15px] w-[15px]" aria-hidden="true">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.451-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77Z" />
      </svg>
    ),
  },
  {
    name: 'LinkedIn',
    href: 'https://www.linkedin.com/company/tamilnaduvolunteers/posts/',
    ariaLabel: 'Tamil Nadu Volunteers on LinkedIn',
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="h-[16px] w-[16px]" aria-hidden="true">
        <path d="M6.94 8.5H3.56V19.5H6.94V8.5ZM5.25 3.5C4.14 3.5 3.25 4.39 3.25 5.5C3.25 6.6 4.14 7.5 5.25 7.5C6.35 7.5 7.25 6.6 7.25 5.5C7.25 4.39 6.35 3.5 5.25 3.5ZM20.44 13.02C20.44 9.88 18.76 8.22 16.05 8.22C14.12 8.22 13.18 9.28 12.71 10.03V8.5H9.34C9.39 9.45 9.34 19.5 9.34 19.5H12.71V13.36C12.71 13.02 12.74 12.69 12.84 12.45C13.11 11.78 13.73 11.09 14.77 11.09C16.13 11.09 16.68 12.13 16.68 13.65V19.5H20.06V13.02H20.44Z" />
      </svg>
    ),
  },
  {
    name: 'YouTube',
    href: 'https://www.youtube.com/channel/UCipkDG8Ltx0sfX_H7K7ApOA',
    ariaLabel: 'Follow Tamil Nadu Volunteers on YouTube (opens in a new tab)',
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="h-[18px] w-[18px]" aria-hidden="true">
        <path d="M21.58 7.19a2.51 2.51 0 0 0-1.77-1.78C18.25 5 12 5 12 5s-6.25 0-7.81.41A2.51 2.51 0 0 0 2.42 7.19 26.2 26.2 0 0 0 2 12a26.2 26.2 0 0 0 .42 4.81 2.51 2.51 0 0 0 1.77 1.78C5.75 19 12 19 12 19s6.25 0 7.81-.41a2.51 2.51 0 0 0 1.77-1.78A26.2 26.2 0 0 0 22 12a26.2 26.2 0 0 0-.42-4.81ZM10 15V9l5.2 3L10 15Z" />
      </svg>
    ),
  },
];

type LegalDialogType = 'privacy' | 'terms' | null;

export function Footer() {
  const { setSelectedCategory } = useApp();
  const navigate = useNavigate();
  const [legalDialog, setLegalDialog] = useState<LegalDialogType>(null);
  const currentYear = new Date().getFullYear();

  useEffect(() => {
    if (!legalDialog) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLegalDialog(null);
    };
    document.addEventListener('keydown', onEsc);
    return () => document.removeEventListener('keydown', onEsc);
  }, [legalDialog]);

  const handleCategoryClick = (category: ArticleCategory) => {
    setSelectedCategory(category);
    navigate('/');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleHomeClick = () => {
    setSelectedCategory(ALL_NEWS_CATEGORY);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLatestDispatchesClick = () => {
    setSelectedCategory(ALL_NEWS_CATEGORY);
    navigate('/');
    window.setTimeout(() => {
      const target = document.getElementById('latest-dispatches-heading');
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }, 120);
  };

  const linkClass =
    'inline-block py-0.5 text-[13.5px] text-[#4E5A50] dark:text-[#BCC7BE] hover:text-[#064B2F] dark:hover:text-[#F5C400] hover:underline decoration-[#F5C400] decoration-2 underline-offset-4 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#064B2F] dark:focus-visible:outline-[#F5C400] rounded-[2px]';

  const headingClass =
    'font-serif text-[16px] font-bold text-[#064B2F] dark:text-[#F5C400] tracking-tight pb-2 mb-4 border-b border-[#064B2F]/18 dark:border-[#F5C400]/25';

  return (
    <footer
      aria-label="Site footer"
      className="relative z-10 mt-16 bg-[#FBF9F4]/95 dark:bg-[#131915]/95 border-t-[3px] border-[#064B2F] dark:border-[#F5C400] text-[#1D261F] dark:text-[#E5ECE6]"
    >
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-7 pt-12 pb-8">
        {/* TOP: Four evenly spaced columns */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-9 lg:gap-10">
          {/* Column 1: About TNV */}
          <div className="space-y-4">
            <Link
              to="/"
              onClick={handleHomeClick}
              className="inline-flex rounded-[4px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#064B2F] dark:focus-visible:outline-[#F5C400]"
            >
              <BrandLogo size="md" showMotto />
            </Link>

            <div>
              <h2 className="font-serif text-[15px] font-bold text-[#064B2F] dark:text-[#F5C400]">
                About Tamil Nadu Volunteers
              </h2>
              <p className="mt-2 text-[13.5px] leading-relaxed text-[#4E5A50] dark:text-[#BCC7BE]">
                Tamil Nadu Volunteers is a community-driven initiative dedicated to creating positive social impact through volunteering, awareness, and community participation across Tamil Nadu.
              </p>
            </div>

            <nav aria-label="About Tamil Nadu Volunteers links">
              <ul className="space-y-1.5">
                <li>
                  <a
                    href="https://tamilnaduvolunteers.org"
                    target="_blank"
                    rel="noopener noreferrer"
                    className={linkClass}
                  >
                    About TNV
                  </a>
                </li>
                <li>
                  <a
                    href="https://tamilnaduvolunteers.org/mission-vision/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className={linkClass}
                  >
                    Our Mission
                  </a>
                </li>
                <li>
                  <a
                    href="https://tamilnaduvolunteers.org/our-team/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className={linkClass}
                  >
                    Our Team
                  </a>
                </li>
              </ul>
            </nav>
          </div>

          {/* Column 2: Explore */}
          <nav aria-label="Explore TNV News">
            <h2 className={headingClass}>Explore</h2>
            <ul className="space-y-1.5">
              <li>
                <Link to="/" onClick={handleHomeClick} className={linkClass}>
                  Home
                </Link>
              </li>
              <li>
                <Link to="/trending" className={linkClass}>
                  Trending
                </Link>
              </li>
              <li>
                <Link to="/district/chennai" className={linkClass}>
                  District News
                </Link>
              </li>
              <li>
                <Link
                  to="/general"
                  onClick={() => setSelectedCategory(ALL_NEWS_CATEGORY)}
                  className={linkClass}
                >
                  What's Happening in TN
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={handleLatestDispatchesClick}
                  className={`${linkClass} text-left cursor-pointer`}
                >
                  Latest Dispatches
                </button>
              </li>
            </ul>
          </nav>

          {/* Column 3: News Categories */}
          <nav aria-label="News categories">
            <h2 className={headingClass}>Categories</h2>
            <ul className="space-y-1.5">
              {FOOTER_CATEGORIES.map((item) => (
                <li key={item.value}>
                  <button
                    type="button"
                    onClick={() => handleCategoryClick(item.value)}
                    className={`${linkClass} text-left cursor-pointer`}
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </nav>

          {/* Column 4: Contact Details */}
          <div id="footer-contact">
            <h2 className={headingClass}>Contact Details</h2>
            <address className="not-italic space-y-3.5 text-[13.5px] text-[#4E5A50] dark:text-[#BCC7BE]">
              {/* Phone */}
              <a
                href={CONTACT_INFO.phoneHref}
                aria-label={`Call Tamil Nadu Volunteers at ${CONTACT_INFO.phoneDisplay}`}
                className="group flex items-start gap-2.5 py-0.5 hover:text-[#064B2F] dark:hover:text-[#F5C400] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#064B2F] dark:focus-visible:outline-[#F5C400] rounded-[2px]"
              >
                <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px] bg-[#EAF1EC] dark:bg-[#1B2B21] text-[#064B2F] dark:text-[#F5C400] group-hover:bg-[#F5C400] group-hover:text-[#003D26] transition-colors">
                  <Phone className="h-3.5 w-3.5" strokeWidth={1.9} aria-hidden="true" />
                </span>
                <span className="leading-snug">
                  <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#626B64] dark:text-[#98A69B]">
                    Phone
                  </span>
                  <span className="font-medium text-[#1D261F] dark:text-[#EEF2EC] group-hover:text-[#064B2F] dark:group-hover:text-[#F5C400] tabular-nums">
                    {CONTACT_INFO.phoneDisplay}
                  </span>
                </span>
              </a>

              {/* WhatsApp */}
              <a
                href={CONTACT_INFO.whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Message Tamil Nadu Volunteers on WhatsApp at ${CONTACT_INFO.phoneDisplay}`}
                className="group flex items-start gap-2.5 py-0.5 hover:text-[#064B2F] dark:hover:text-[#F5C400] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#064B2F] dark:focus-visible:outline-[#F5C400] rounded-[2px]"
              >
                <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px] bg-[#EAF1EC] dark:bg-[#1B2B21] text-[#064B2F] dark:text-[#F5C400] group-hover:bg-[#F5C400] group-hover:text-[#003D26] transition-colors">
                  <MessageCircle className="h-3.5 w-3.5" strokeWidth={1.9} aria-hidden="true" />
                </span>
                <span className="leading-snug">
                  <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#626B64] dark:text-[#98A69B]">
                    WhatsApp
                  </span>
                  <span className="font-medium text-[#1D261F] dark:text-[#EEF2EC] group-hover:text-[#064B2F] dark:group-hover:text-[#F5C400] tabular-nums">
                    {CONTACT_INFO.phoneDisplay}
                  </span>
                </span>
              </a>

              {/* Email */}
              <a
                href={CONTACT_INFO.emailComposeHref}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Email Tamil Nadu Volunteers at ${CONTACT_INFO.email}`}
                className="group flex items-start gap-2.5 py-0.5 hover:text-[#064B2F] dark:hover:text-[#F5C400] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#064B2F] dark:focus-visible:outline-[#F5C400] rounded-[2px]"
              >
                <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px] bg-[#EAF1EC] dark:bg-[#1B2B21] text-[#064B2F] dark:text-[#F5C400] group-hover:bg-[#F5C400] group-hover:text-[#003D26] transition-colors">
                  <Mail className="h-3.5 w-3.5" strokeWidth={1.9} aria-hidden="true" />
                </span>
                <span className="min-w-0 leading-snug">
                  <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#626B64] dark:text-[#98A69B]">
                    Email
                  </span>
                  <span className="font-medium text-[#1D261F] dark:text-[#EEF2EC] group-hover:text-[#064B2F] dark:group-hover:text-[#F5C400] break-all">
                    {CONTACT_INFO.email}
                  </span>
                </span>
              </a>

              {/* Address */}
              <a
                href={CONTACT_INFO.mapsHref}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Open Tamil Nadu Volunteers office address in Google Maps"
                className="group flex items-start gap-2.5 py-0.5 hover:text-[#064B2F] dark:hover:text-[#F5C400] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#064B2F] dark:focus-visible:outline-[#F5C400] rounded-[2px]"
              >
                <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px] bg-[#EAF1EC] dark:bg-[#1B2B21] text-[#064B2F] dark:text-[#F5C400] group-hover:bg-[#F5C400] group-hover:text-[#003D26] transition-colors">
                  <MapPin className="h-3.5 w-3.5" strokeWidth={1.9} aria-hidden="true" />
                </span>
                <span className="leading-relaxed">
                  <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#626B64] dark:text-[#98A69B]">
                    Address
                  </span>
                  <span className="block text-[#3F4B41] dark:text-[#CFD9D1] group-hover:text-[#064B2F] dark:group-hover:text-[#F5C400]">
                    {CONTACT_INFO.addressLines.map((line) => (
                      <span key={line} className="block">
                        {line}
                      </span>
                    ))}
                  </span>
                </span>
              </a>
            </address>
          </div>
        </div>

        {/* MIDDLE: Centered Social Media Section */}
        {SOCIAL_LINKS.some((social) => Boolean(social.href)) && (
          <div className="mt-10 pt-7 border-t border-[#DCD5C6] dark:border-[#263029] text-center">
            <p className="font-serif text-[15px] font-bold text-[#064B2F] dark:text-[#F5C400]">
              Follow TNV on Social Media
            </p>
            <nav
              aria-label="Tamil Nadu Volunteers social media links"
              className="mt-4 flex flex-wrap items-center justify-center gap-3"
            >
              {SOCIAL_LINKS.filter((social) => Boolean(social.href)).map((social) => (
                <a
                  key={social.name}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={social.ariaLabel}
                  title={social.name}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#064B2F]/25 dark:border-[#F5C400]/30 bg-white dark:bg-[#1A211C] text-[#064B2F] dark:text-[#E5ECE6] hover:bg-[#F5C400] hover:border-[#F5C400] hover:text-[#003D26] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#064B2F] dark:focus-visible:outline-[#F5C400]"
                >
                  {social.icon}
                </a>
              ))}
            </nav>
          </div>
        )}

        {/* BOTTOM: Copyright & Legal Links */}
        <div className="mt-7 pt-5 border-t border-[#DCD5C6] dark:border-[#263029] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#626B64] dark:text-[#9CA89E]">
          <p className="text-center sm:text-left">
            © {currentYear} Tamil Nadu Volunteers. All Rights Reserved.
          </p>
          <nav aria-label="Legal and contact links" className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
            <button
              type="button"
              onClick={() => setLegalDialog('privacy')}
              className="hover:text-[#064B2F] dark:hover:text-[#F5C400] hover:underline underline-offset-4 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#064B2F] dark:focus-visible:outline-[#F5C400] rounded-[2px]"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => setLegalDialog('terms')}
              className="hover:text-[#064B2F] dark:hover:text-[#F5C400] hover:underline underline-offset-4 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#064B2F] dark:focus-visible:outline-[#F5C400] rounded-[2px]"
            >
              Terms &amp; Conditions
            </button>
            <a
              href={CONTACT_INFO.emailHref}
              className="hover:text-[#064B2F] dark:hover:text-[#F5C400] hover:underline underline-offset-4 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#064B2F] dark:focus-visible:outline-[#F5C400] rounded-[2px]"
            >
              Contact Us
            </a>
          </nav>
        </div>
      </div>

      {/* Accessible Legal Summary Dialog */}
      {legalDialog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55"
          role="dialog"
          aria-modal="true"
          aria-labelledby="footer-legal-title"
        >
          <div className="w-full max-w-lg bg-white dark:bg-[#171D19] border border-[#DFD9CC] dark:border-[#2E3831] rounded-[6px] p-6 space-y-4 shadow-[0_12px_32px_rgba(0,0,0,0.2)]">
            <div className="flex items-start justify-between gap-3">
              <h3
                id="footer-legal-title"
                className="font-serif text-xl font-bold text-[#064B2F] dark:text-[#F5C400]"
              >
                {legalDialog === 'privacy' ? 'Privacy Policy' : 'Terms & Conditions'}
              </h3>
              <button
                type="button"
                onClick={() => setLegalDialog(null)}
                aria-label="Close dialog"
                className="p-1.5 rounded-[4px] text-[#626B64] hover:text-[#141A15] dark:hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <p className="text-sm text-[#3F4B41] dark:text-[#CFD9D1] leading-relaxed">
              {legalDialog === 'privacy'
                ? 'Tamil Nadu Volunteers (TNV News) respects reader and contributor privacy. Preferences, saved stories, and submitted reports in this edition are stored strictly in your browser session and are never shared with third-party advertisers. For official data inquiries, contact tamilnaduvolunteers@gmail.com.'
                : 'Content published on TNV News supports community journalism and volunteer awareness across Tamil Nadu. Readers and contributors agree to submit accurate reports and follow respectful community standards. For editorial permissions or corrections, reach out via tamilnaduvolunteers@gmail.com.'}
            </p>
            <div className="flex justify-end pt-2 border-t border-[#EAE4D7] dark:border-[#29322C]">
              <button
                type="button"
                onClick={() => setLegalDialog(null)}
                className="px-4 py-2 text-xs font-semibold rounded-[4px] bg-[#064B2F] hover:bg-[#003D26] text-white cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </footer>
  );
}
