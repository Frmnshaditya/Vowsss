import { useEffect, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight, ChevronDown, Menu, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { NAV_ITEMS, VENTURES } from '../data/ecosystem';
import { VowsssLogoMark } from './VowsssLogoMark';

interface NavbarProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  hasDarkHero?: boolean;
}

export function Navbar({
  currentPath,
  onNavigate,
  hasDarkHero = false,
}: NavbarProps) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [brandsOpen, setBrandsOpen] = useState(false);
  const [mobileBrandsOpen, setMobileBrandsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 36);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
        setBrandsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setBrandsOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, []);

  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  const useLightText = hasDarkHero && !mobileOpen;

  const primaryNavLinks = NAV_ITEMS.slice(0, 4);
  const contactItem = NAV_ITEMS[4];

  const isActive = (path: string) => {
    if (path === '/news') {
      return currentPath === '/news' || currentPath.startsWith('/news/');
    }
    return currentPath === path;
  };

  const handleLinkClick = (path: string) => {
    setMobileOpen(false);
    setBrandsOpen(false);
    setMobileBrandsOpen(false);
    onNavigate(path);
  };

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          hasDarkHero
            ? isScrolled
              ? 'bg-[#040d0f]/95 text-white backdrop-blur-md border-b border-white/15'
              : 'bg-transparent text-white border-b border-white/10'
            : 'bg-white/95 text-black backdrop-blur-md border-b border-[#E5E5E5]'
        }`}
      >
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-8 px-6 md:h-20 lg:px-12">
          {/* Zona 1: Logo transparan Vowsss + STUDIO seperti di screen loading */}
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              handleLinkClick('/');
            }}
            aria-label="Beranda Vowsss Studio"
            className="inline-flex items-center whitespace-nowrap shrink-0 transition-transform duration-200 hover:scale-[1.03]"
          >
            <VowsssLogoMark
              surface={useLightText || mobileOpen ? 'dark' : 'light'}
              className="h-11 w-auto md:h-[58px]"
              showStudio
            />
          </a>

          {/* Zona 2: Tautan navigasi utama */}
          <nav
            aria-label="Navigasi utama"
            className="hidden items-center gap-7 lg:flex xl:gap-10"
          >
            {primaryNavLinks.map((item) => {
              const active = isActive(item.path);

              if (item.path === '/brands') {
                return (
                  <div
                    key={item.path}
                    ref={dropdownRef}
                    className="relative"
                    onMouseEnter={() => setBrandsOpen(true)}
                    onMouseLeave={() => setBrandsOpen(false)}
                  >
                    <button
                      type="button"
                      aria-expanded={brandsOpen}
                      aria-haspopup="menu"
                      onClick={() => setBrandsOpen((prev) => !prev)}
                      className={`group relative inline-flex items-center gap-1.5 py-2 text-sm font-medium tracking-[0.02em] whitespace-nowrap shrink-0 transition-opacity duration-200 ${
                        active || brandsOpen
                          ? 'opacity-100 font-semibold'
                          : 'opacity-80 hover:opacity-100'
                      }`}
                    >
                      <span>{item.label}</span>
                      <ChevronDown
                        className={`h-3.5 w-3.5 transition-transform duration-200 ${
                          brandsOpen ? 'rotate-180' : ''
                        }`}
                      />
                      <span
                        aria-hidden="true"
                        className={`absolute bottom-0.5 left-0 h-[1.5px] w-full origin-left transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                          useLightText ? 'bg-white' : 'bg-black'
                        } ${
                          active || brandsOpen
                            ? 'scale-x-100'
                            : 'scale-x-0 group-hover:scale-x-100'
                        }`}
                      />
                    </button>

                    <AnimatePresence>
                      {brandsOpen && (
                        <motion.div
                          initial={
                            prefersReducedMotion
                              ? { opacity: 1 }
                              : { opacity: 0, y: 6 }
                          }
                          animate={{ opacity: 1, y: 0 }}
                          exit={
                            prefersReducedMotion
                              ? { opacity: 0 }
                              : { opacity: 0, y: 4 }
                          }
                          transition={{
                            duration: 0.18,
                            ease: [0.16, 1, 0.3, 1],
                          }}
                          role="menu"
                          aria-label="Daftar Usaha Kami"
                          className="absolute top-full left-0 pt-3"
                        >
                          <div
                            className={`w-[300px] border p-2 shadow-[0_18px_42px_rgba(0,0,0,0.16)] ${
                              useLightText
                                ? 'border-white/15 bg-black/95 text-white backdrop-blur-md'
                                : 'border-[#E5E5E5] bg-white text-black'
                            }`}
                          >
                            {VENTURES.map((venture) => (
                              <div key={venture.id}>
                                <a
                                  href={item.path}
                                  role="menuitem"
                                  onClick={(e) => {
                                    e.preventDefault();
                                    handleLinkClick(item.path);
                                  }}
                                  className={`group/item flex items-center justify-between gap-3 px-3.5 py-3 transition-colors ${
                                    useLightText
                                      ? 'hover:bg-white/10'
                                      : 'hover:bg-[#F5F5F5]'
                                  }`}
                                >
                                  <div>
                                    <span className="block font-display text-sm font-bold tracking-tight">
                                      {venture.name}
                                    </span>
                                    <span
                                      className={`mt-0.5 block text-xs ${
                                        useLightText
                                          ? 'text-white/65'
                                          : 'text-[#888888]'
                                      }`}
                                    >
                                      Undangan Pernikahan Digital
                                    </span>
                                  </div>
                                  <ArrowRight className="h-4 w-4 shrink-0 opacity-70 transition-transform duration-200 group-hover/item:translate-x-1 group-hover/item:opacity-100" />
                                </a>

                                <div
                                  className={`my-1 border-t ${
                                    useLightText
                                      ? 'border-white/10'
                                      : 'border-[#E5E5E5]'
                                  }`}
                                />

                                <a
                                  href={venture.websiteUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  role="menuitem"
                                  onClick={() => setBrandsOpen(false)}
                                  className={`flex items-center justify-between px-3.5 py-2.5 text-xs font-medium transition-colors ${
                                    useLightText
                                      ? 'text-white/75 hover:bg-white/10 hover:text-white'
                                      : 'text-[#171717]/80 hover:bg-[#F5F5F5] hover:text-black'
                                  }`}
                                >
                                  <span>Kunjungi vowsssdigital.vowsss.com</span>
                                  <ArrowUpRight className="h-3.5 w-3.5 opacity-70" />
                                </a>
                              </div>
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              }

              return (
                <a
                  key={item.path}
                  href={item.path}
                  onClick={(e) => {
                    e.preventDefault();
                    handleLinkClick(item.path);
                  }}
                  className={`group relative py-2 text-sm font-medium tracking-[0.02em] whitespace-nowrap shrink-0 transition-opacity duration-200 ${
                    active
                      ? 'opacity-100 font-semibold'
                      : 'opacity-80 hover:opacity-100'
                  }`}
                >
                  {item.label}
                  <span
                    aria-hidden="true"
                    className={`absolute bottom-0.5 left-0 h-[1.5px] w-full origin-left transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                      useLightText ? 'bg-white' : 'bg-black'
                    } ${active ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'}`}
                  />
                </a>
              );
            })}
          </nav>

          {/* Zona 3: Aksi utama + menu seluler */}
          <div className="flex items-center gap-4 shrink-0">
            <a
              href={contactItem.path}
              onClick={(e) => {
                e.preventDefault();
                handleLinkClick(contactItem.path);
              }}
              className={`hidden lg:inline-flex items-center justify-center px-5 py-2.5 text-sm font-medium tracking-[0.02em] whitespace-nowrap shrink-0 border transition-all duration-200 ${
                isActive(contactItem.path)
                  ? useLightText
                    ? 'bg-white text-black border-white'
                    : 'bg-black text-white border-black'
                  : useLightText
                    ? 'border-white/50 text-white hover:bg-white hover:text-black hover:border-white'
                    : 'border-black text-black hover:bg-black hover:text-white'
              }`}
            >
              {contactItem.label}
            </a>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
              className="inline-flex h-11 w-11 items-center justify-center lg:hidden"
            >
              {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </header>

      {/* Menu Seluler Layar Penuh */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 z-40 flex flex-col justify-between overflow-y-auto bg-black px-6 pt-24 pb-10 text-white lg:hidden"
          >
            <nav aria-label="Navigasi seluler" className="flex flex-col border-t border-white/15">
              {NAV_ITEMS.map((item, idx) => {
                const active = isActive(item.path);

                if (item.path === '/brands') {
                  return (
                    <motion.div
                      key={item.path}
                      initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.35,
                        delay: prefersReducedMotion ? 0 : idx * 0.04,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      className="border-b border-white/15"
                    >
                      <button
                        type="button"
                        aria-expanded={mobileBrandsOpen}
                        onClick={() => setMobileBrandsOpen((prev) => !prev)}
                        className={`flex min-h-[56px] w-full items-center justify-between font-display text-2xl font-medium tracking-tight transition-colors ${
                          active || mobileBrandsOpen
                            ? 'text-white'
                            : 'text-white/75 hover:text-white'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2.5">
                          <span>{item.label}</span>
                          <ChevronDown
                            className={`h-5 w-5 transition-transform duration-200 ${
                              mobileBrandsOpen ? 'rotate-180' : ''
                            }`}
                          />
                        </span>
                        <span className="text-xs font-sans tracking-[0.2em] text-white/40">
                          0{idx + 1}
                        </span>
                      </button>

                      <AnimatePresence>
                        {mobileBrandsOpen && (
                          <motion.div
                            initial={
                              prefersReducedMotion
                                ? { opacity: 1 }
                                : { opacity: 0, height: 0 }
                            }
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={
                              prefersReducedMotion
                                ? { opacity: 0 }
                                : { opacity: 0, height: 0 }
                            }
                            transition={{ duration: 0.22 }}
                            className="overflow-hidden pb-4 pl-4"
                          >
                            {VENTURES.map((venture) => (
                              <div
                                key={venture.id}
                                className="flex flex-col gap-2 border-l border-white/20 pl-4"
                              >
                                <a
                                  href={item.path}
                                  onClick={(e) => {
                                    e.preventDefault();
                                    handleLinkClick(item.path);
                                  }}
                                  className="flex items-center justify-between py-2 font-display text-lg font-medium text-white/90 hover:text-white"
                                >
                                  <span>{venture.name}</span>
                                  <ArrowRight className="h-4 w-4 text-white/60" />
                                </a>
                                <a
                                  href={venture.websiteUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 py-1 text-xs text-white/60 hover:text-white"
                                >
                                  <span>vowsssdigital.vowsss.com</span>
                                  <ArrowUpRight className="h-3.5 w-3.5" />
                                </a>
                              </div>
                            ))}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.div>
                  );
                }

                return (
                  <motion.a
                    key={item.path}
                    href={item.path}
                    onClick={(e) => {
                      e.preventDefault();
                      handleLinkClick(item.path);
                    }}
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.35,
                      delay: prefersReducedMotion ? 0 : idx * 0.04,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className={`flex min-h-[56px] items-center justify-between border-b border-white/15 font-display text-2xl font-medium tracking-tight transition-colors ${
                      active ? 'text-white' : 'text-white/75 hover:text-white'
                    }`}
                  >
                    <span>{item.label}</span>
                    <span className="text-xs font-sans tracking-[0.2em] text-white/40">
                      0{idx + 1}
                    </span>
                  </motion.a>
                );
              })}
            </nav>

            <div className="mt-8 border-t border-white/15 pt-6">
              <p className="font-display text-sm font-medium text-white">
                Vowsss
              </p>
              <p className="mt-1 text-xs text-white/60">
                Membangun ide. Menciptakan usaha.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
