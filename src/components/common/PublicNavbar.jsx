import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, ArrowRight } from 'lucide-react';

const navLinks = [
    { label: 'Features', to: '/features' },
    { label: 'How it works', to: '/how-it-works' },
    { label: 'Campus life', to: '/campus-life', aliases: ['/campus'] },
    { label: 'Tracks', to: '/tracks' },
    { label: 'LMS Team', to: '/team' },
    { label: 'FAQ', to: '/faq' },
];

const PublicNavbar = () => {
    const location = useLocation();
    const [mobileMenu, setMobileMenu] = useState(false);
    const [scrolled, setScrolled] = useState(false);

    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 10);
        window.addEventListener('scroll', onScroll, { passive: true });
        onScroll();
        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    useEffect(() => {
        setMobileMenu(false);
        window.scrollTo({ top: 0, behavior: 'auto' });
    }, [location.pathname]);

    const isActiveLink = (link) => {
        if (location.pathname === link.to) return true;
        if (link.aliases && link.aliases.includes(location.pathname)) return true;
        return false;
    };

    return (
        <header
            className={`fixed top-0 inset-x-0 z-50 transition-all duration-200 ${
                scrolled
                    ? 'bg-white/95 backdrop-blur-md border-b border-slate-200/90 shadow-[0_6px_24px_-12px_rgba(15,23,42,0.12)]'
                    : 'bg-white/90 backdrop-blur-sm border-b border-slate-200/70'
            }`}
        >
            <div className="w-full max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-14 xl:px-20 h-[72px] flex items-center justify-between gap-6">
                {/* Brand */}
                <Link to="/" className="flex items-center gap-3 shrink-0">
                    <img
                        src="/assets/cropped-New-logo-footer-270x270.png"
                        alt="Ethnotech Academy"
                        className="h-9 w-9 object-contain"
                    />
                    <div className="leading-tight">
                        <span className="block text-[15.5px] font-semibold text-slate-950 tracking-tight">
                            Ethnotech Academy
                        </span>
                        <span className="block text-[11px] font-medium text-slate-500">
                            Campus ERP &amp; Learning Portal
                        </span>
                    </div>
                </Link>

                {/* Primary Navigation */}
                <nav className="hidden lg:flex items-center gap-1 px-1.5 py-1 rounded-xl bg-slate-50/90 border border-slate-200/80">
                    {navLinks.map((l) => {
                        const active = isActiveLink(l);
                        return (
                            <Link
                                key={l.label}
                                to={l.to}
                                className={`px-3.5 py-1.5 rounded-lg text-[13.5px] transition-colors ${
                                    active
                                        ? 'text-[#004AAD] font-semibold bg-white shadow-2xs border border-slate-200/80'
                                        : 'text-slate-600 hover:text-slate-950 hover:bg-white/70 font-medium'
                                }`}
                            >
                                {l.label}
                            </Link>
                        );
                    })}
                </nav>

                {/* Right CTA */}
                <div className="hidden lg:flex items-center gap-3 shrink-0">
                    <Link
                        to="/login"
                        className="inline-flex items-center gap-2 text-[13.5px] font-semibold px-5 py-2.5 rounded-xl bg-[#004AAD] hover:bg-[#003882] text-white shadow-[0_4px_14px_-4px_rgba(0,74,173,0.45)] transition-colors"
                    >
                        Student Login
                        <ArrowRight size={15} />
                    </Link>
                </div>

                {/* Mobile Toggle */}
                <button
                    onClick={() => setMobileMenu(!mobileMenu)}
                    className="lg:hidden p-2 -mr-2 text-slate-700 hover:text-slate-950 cursor-pointer"
                    aria-label="Toggle navigation menu"
                >
                    {mobileMenu ? <X size={22} /> : <Menu size={22} />}
                </button>
            </div>

            {/* Mobile Drawer */}
            {mobileMenu && (
                <div className="lg:hidden border-t border-slate-200 bg-white px-6 sm:px-10 py-5 shadow-lg">
                    <div className="space-y-1">
                        {navLinks.map((l) => {
                            const active = isActiveLink(l);
                            return (
                                <Link
                                    key={l.label}
                                    to={l.to}
                                    onClick={() => setMobileMenu(false)}
                                    className={`block py-2.5 px-3.5 rounded-lg text-[15px] ${
                                        active
                                            ? 'text-[#004AAD] font-semibold bg-[#004AAD]/[0.07]'
                                            : 'text-slate-700 hover:bg-slate-50 font-medium'
                                    }`}
                                >
                                    {l.label}
                                </Link>
                            );
                        })}
                    </div>
                    <div className="pt-4 mt-4 border-t border-slate-200">
                        <Link
                            to="/login"
                            onClick={() => setMobileMenu(false)}
                            className="flex items-center justify-center gap-2 w-full text-center text-[14px] font-semibold py-3 rounded-xl bg-[#004AAD] hover:bg-[#003882] text-white transition-colors"
                        >
                            Student Login
                            <ArrowRight size={15} />
                        </Link>
                    </div>
                </div>
            )}
        </header>
    );
};

export default PublicNavbar;
