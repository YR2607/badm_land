import { FC, useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, Globe } from 'lucide-react';

const languages = [
  { code: 'ro', name: 'Română', flag: '🇷🇴' },
  { code: 'ru', name: 'Русский', flag: '🇷🇺' },
  { code: 'en', name: 'English', flag: '🇺🇸' },
];

interface LanguageSwitcherProps {
  inline?: boolean;
  onSelect?: () => void;
}

const LanguageSwitcher: FC<LanguageSwitcherProps> = ({ inline = false, onSelect }) => {
  const { i18n } = useTranslation();
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const currentLanguage = languages.find(lang => lang.code === i18n.language) || languages[0];

  // /ro/about → /en/about
  const pathFor = (langCode: string) => {
    const rest = location.pathname.replace(/^\/(ro|ru|en)(?=\/|$)/, '').replace(/^\/$/, '');
    return `/${langCode}${rest}${location.search}${location.hash}`;
  };

  const handleLanguageChange = (langCode: string) => {
    i18n.changeLanguage(langCode);
    localStorage.setItem('i18nextLng', langCode);
    setIsOpen(false);
    onSelect?.();
  };

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen]);

  // Inline variant for the mobile menu: all languages visible, no dropdown
  // (an absolute-positioned dropdown would be clipped by the menu's overflow-hidden).
  if (inline) {
    return (
      <div className="flex flex-wrap gap-1.5" aria-label={i18n.t('navigation.languageSelect')}>
        {languages.map((language) => (
          <Link
            key={language.code}
            to={pathFor(language.code)}
            hrefLang={language.code}
            onClick={() => handleLanguageChange(language.code)}
            aria-current={currentLanguage.code === language.code ? 'true' : undefined}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-colors ${
              currentLanguage.code === language.code
                ? 'bg-zenith-crimson text-white'
                : 'bg-gray-100 text-zenith-black hover:bg-zenith-black hover:text-white'
            }`}
          >
            <span className="text-base leading-none">{language.flag}</span>
            <span>{language.name}</span>
          </Link>
        ))}
      </div>
    );
  }

  return (
    <div className="relative" ref={containerRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-label={i18n.t('navigation.languageSelect')}
        className="flex items-center space-x-2 px-3 py-2 text-sm font-medium text-gray-700 hover:text-primary-blue transition-colors duration-200 rounded-lg hover:bg-gray-50"
      >
        <Globe className="w-4 h-4" />
        <span className="hidden sm:inline">{currentLanguage.flag}</span>
        <span className="hidden md:inline">{currentLanguage.name}</span>
        <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-10" onClick={() => setIsOpen(false)} />
      )}

      {/* Dropdown stays in the DOM so crawlers see the language links */}
          <div className={`${isOpen ? '' : 'hidden'} absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-20`}>
            {languages.map((language) => (
              <Link
                key={language.code}
                to={pathFor(language.code)}
                hrefLang={language.code}
                onClick={() => handleLanguageChange(language.code)}
                aria-current={currentLanguage.code === language.code ? 'true' : undefined}
                className={`w-full px-4 py-2 text-left text-sm hover:bg-gray-50 transition-colors duration-200 flex items-center space-x-3 ${
                  currentLanguage.code === language.code
                    ? 'text-primary-blue bg-blue-50'
                    : 'text-gray-700'
                }`}
              >
                <span className="text-lg">{language.flag}</span>
                <span>{language.name}</span>
                {currentLanguage.code === language.code && (
                  <span className="ml-auto text-primary-blue">✓</span>
                )}
              </Link>
            ))}
          </div>
    </div>
  );
};

export default LanguageSwitcher;
