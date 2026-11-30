import React, { useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';

export type ActiveTab = 'questionnaire' | 'catalog' | 'admin';

interface TopBarProps {
  activeTab: ActiveTab;
  cartCount: number;
  onNavigate: (tab: ActiveTab) => void;
  onLoadSample: () => void;
  onOpenCartOrConsult: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  cartCount,
  onNavigate,
  onLoadSample,
  onOpenCartOrConsult,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoError, setLogoError] = useState(false);

  const navLinkClass = (isActive: boolean) =>
    `text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 py-1 border-b-2 ${
      isActive
        ? 'text-[#000100] border-[#E65D0E]'
        : 'text-[#626262] border-transparent hover:text-[#000100] hover:border-[#E7DED9]'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-[#E7DED9]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element brand wordmark / official logo */}
        <button
          type="button"
          onClick={() => onNavigate('questionnaire')}
          className="flex items-center whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E65D0E] rounded-sm"
        >
          {!logoError ? (
            <img
              src="https://cdn.myshoptet.com/usr/www.krmeniprokone.cz/user/logos/logo-5.svg"
              alt="krmeniprokone.cz"
              referrerPolicy="no-referrer"
              onError={() => setLogoError(true)}
              className="h-8 w-auto object-contain"
            />
          ) : (
            <span className="font-display text-xl font-bold tracking-tight text-[#000100]">
              krmeniprokone.cz
            </span>
          )}
        </button>

        {/* Zone 2: 4 concise single-line nav links */}
        <nav className="hidden md:flex items-center gap-6" aria-label="Hlavní navigace">
          <button
            type="button"
            onClick={() => onNavigate('questionnaire')}
            className={`${navLinkClass(activeTab === 'questionnaire')} cursor-pointer`}
          >
            Dotazník
          </button>
          <button
            type="button"
            onClick={() => onNavigate('catalog')}
            className={`${navLinkClass(activeTab === 'catalog')} cursor-pointer`}
          >
            Katalog krmiv
          </button>
          <button
            type="button"
            onClick={onLoadSample}
            className={`${navLinkClass(false)} cursor-pointer`}
          >
            Ukázkový scénář
          </button>
          <button
            type="button"
            onClick={() => onNavigate('admin')}
            className={`${navLinkClass(activeTab === 'admin')} cursor-pointer`}
          >
            Shoptet & pravidla
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenCartOrConsult}
            className="hidden sm:inline-flex items-center justify-center gap-1.5 px-5 py-2.5 text-xs font-semibold text-white bg-[#E65D0E] hover:bg-[#EE8906] rounded-[6px] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#E65D0E]"
          >
            {cartCount > 0 ? (
              <>
                <ShoppingBag className="w-3.5 h-3.5" />
                <span className="tabular-nums">Košík ({cartCount})</span>
              </>
            ) : (
              <span>Konzultace</span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-[6px] border border-[#E7DED9] text-[#000100] hover:bg-[#FBF7F8] cursor-pointer"
            aria-label={mobileOpen ? 'Zavřít menu' : 'Otevřít menu'}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-[#E7DED9] bg-white px-4 py-3 space-y-2">
          <button
            type="button"
            onClick={() => {
              onNavigate('questionnaire');
              setMobileOpen(false);
            }}
            className="block w-full text-left py-2.5 px-3 rounded-lg text-sm font-medium text-[#242424] hover:bg-[#FBF7F8]"
          >
            Dotazník
          </button>
          <button
            type="button"
            onClick={() => {
              onNavigate('catalog');
              setMobileOpen(false);
            }}
            className="block w-full text-left py-2.5 px-3 rounded-lg text-sm font-medium text-[#242424] hover:bg-[#FBF7F8]"
          >
            Katalog krmiv
          </button>
          <button
            type="button"
            onClick={() => {
              onLoadSample();
              setMobileOpen(false);
            }}
            className="block w-full text-left py-2.5 px-3 rounded-lg text-sm font-medium text-[#242424] hover:bg-[#FBF7F8]"
          >
            Ukázkový scénář
          </button>
          <button
            type="button"
            onClick={() => {
              onNavigate('admin');
              setMobileOpen(false);
            }}
            className="block w-full text-left py-2.5 px-3 rounded-lg text-sm font-medium text-[#242424] hover:bg-[#FBF7F8]"
          >
            Shoptet & pravidla
          </button>
          <button
            type="button"
            onClick={() => {
              onOpenCartOrConsult();
              setMobileOpen(false);
            }}
            className="w-full mt-2 py-2.5 px-4 rounded-[6px] text-sm font-semibold text-white bg-[#E65D0E]"
          >
            {cartCount > 0 ? `Košík (${cartCount})` : 'Individuální konzultace'}
          </button>
        </div>
      )}
    </header>
  );
};
