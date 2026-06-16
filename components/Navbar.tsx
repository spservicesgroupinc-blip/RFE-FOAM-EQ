import React, { useState, useEffect } from 'react';
import { ShoppingCart, Menu, X, Search, ArrowRight } from 'lucide-react';
import { ViewState } from '../types';

interface NavbarProps {
  cartCount: number;
  currentView: ViewState;
  onNavigate: (view: ViewState) => void;
  onToggleCart: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ cartCount, currentView, onNavigate, onToggleCart }) => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Always dark text for light theme header
  const textColorClass = 'text-rfe-text';
  const hoverColorClass = 'hover:text-rfe-red';
  
  // Padding adjustment based on scroll is now applied to inner container
  const innerPadding = scrolled ? 'py-3' : 'py-4';

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-xl border-b border-gray-200 shadow-sm font-sans flex flex-col">
      
      <div className={`container mx-auto px-6 flex justify-between items-center max-w-7xl w-full transition-all duration-300 ${innerPadding}`}>
        {/* Logo */}
        <div 
          className="flex items-center gap-2 cursor-pointer group"
          onClick={() => onNavigate('HOME')}
        >
          <div className="w-10 h-10 bg-rfe-red transform -skew-x-12 flex items-center justify-center shadow-md group-hover:scale-105 transition-transform">
            <span className="font-logo font-black text-white text-xl skew-x-12">RFE</span>
          </div>
          <div className="hidden md:block">
            <h1 className={`font-display font-black text-2xl italic tracking-tighter leading-none ${textColorClass}`}>
              RFE <span className="text-rfe-red">.</span>
            </h1>
            <p className="text-[0.6rem] font-bold tracking-[0.2em] text-rfe-red uppercase">Foam Equipment</p>
          </div>
        </div>

        {/* Desktop Links */}
        <div className="hidden lg:flex items-center gap-8">
          {['Home', 'Catalog', 'Software', 'Service', 'Blog'].map((item) => (
            <button
              key={item}
              onClick={() => {
                if (item === 'Home') onNavigate('HOME');
                if (item === 'Catalog') onNavigate('CATALOG');
                if (item === 'Software') onNavigate('SOFTWARE');
                if (item === 'Service') onNavigate('SERVICE');
                if (item === 'Blog') onNavigate('BLOG');
              }}
              className={`text-sm font-bold uppercase tracking-widest ${textColorClass} ${hoverColorClass} transition-colors relative group`}
            >
              {item}
              <span className={`absolute -bottom-1 left-0 h-0.5 bg-rfe-red transition-all ${
                (item === 'Home' && currentView === 'HOME') ||
                (item === 'Catalog' && currentView === 'CATALOG') ||
                (item === 'Software' && currentView === 'SOFTWARE') ||
                (item === 'Service' && currentView === 'SERVICE') ||
                (item === 'Blog' && currentView === 'BLOG')
                ? 'w-full' : 'w-0 group-hover:w-full'
              }`} />
            </button>
          ))}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-4">
          
          {/* Eye Catching Subscription Button - Kept but smaller priority since we have the banner */}
          <button 
            onClick={() => onNavigate('SUBSCRIPTION')}
            className="hidden xl:flex bg-black text-white px-4 py-2 font-black uppercase italic transform -skew-x-12 hover:scale-105 transition-all shadow-hard-red hover:shadow-hard-yellow items-center gap-2 border-2 border-transparent"
          >
            <span className="skew-x-12 text-xs tracking-wider">View Plans</span>
            <ArrowRight className="w-4 h-4 skew-x-12" />
          </button>

          <button className={`hidden md:flex p-2 ${textColorClass} hover:text-rfe-red transition-colors`}>
            <Search className="w-5 h-5" />
          </button>
          
          <button 
            onClick={onToggleCart}
            className={`relative p-2 ${textColorClass} hover:text-rfe-red transition-colors group`}
          >
            <ShoppingCart className="w-6 h-6 group-hover:scale-110 transition-transform" />
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-rfe-red text-white text-xs font-bold flex items-center justify-center rounded-sm transform -skew-x-12 shadow-sm">
                <span className="skew-x-12">{cartCount}</span>
              </span>
            )}
          </button>

          <button 
            className={`md:hidden p-2 ${textColorClass}`}
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? <X /> : <Menu />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="absolute top-full left-0 right-0 bg-white border-b border-gray-200 p-6 flex flex-col gap-4 md:hidden animate-in slide-in-from-top-4 shadow-xl z-50">
           <button
            onClick={() => {
              onNavigate('SUBSCRIPTION');
              setMobileMenuOpen(false);
            }}
            className="bg-rfe-yellow text-black px-4 py-3 font-black uppercase italic text-center"
          >
            NEW! Gun Subscription
          </button>
          {['Home', 'Catalog', 'Software', 'Service', 'Blog'].map((item) => (
            <button
              key={item}
              onClick={() => {
                if (item === 'Home') onNavigate('HOME');
                if (item === 'Catalog') onNavigate('CATALOG');
                if (item === 'Software') onNavigate('SOFTWARE');
                if (item === 'Service') onNavigate('SERVICE');
                if (item === 'Blog') onNavigate('BLOG');
                setMobileMenuOpen(false);
              }}
              className="text-left text-lg font-display font-black uppercase text-rfe-text hover:text-rfe-red"
            >
              {item}
            </button>
          ))}
        </div>
      )}
    </nav>
  );
};