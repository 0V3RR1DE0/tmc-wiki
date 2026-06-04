'use client';
import Link from 'next/link';
import { Search, User as UserIcon, Settings, LogOut, Menu, X } from 'lucide-react';
import { useAuth } from '@/lib/hooks/useAuth';
import { useState, useEffect } from 'react';
import { createClient } from '@/utils/supabase/client';
import { useRouter, usePathname } from 'next/navigation';
import { Button } from '@/components/ui/Button';

const NavLinks = () => (
  <>
    <Link href="/wiki" className="text-[15px] font-medium text-[var(--color-dusty-lavender-300)] hover:text-[var(--color-muted-teal-300)] transition-ui block py-2 md:py-0">Wiki</Link>
    <Link href="/schematics" className="text-[15px] font-medium text-[var(--color-dusty-lavender-300)] hover:text-[var(--color-muted-teal-300)] transition-ui block py-2 md:py-0">Schematics</Link>
    <Link href="/glossary" className="text-[15px] font-medium text-[var(--color-dusty-lavender-300)] hover:text-[var(--color-muted-teal-300)] transition-ui block py-2 md:py-0">Glossary</Link>
  </>
);

export default function Navbar() {
  const { user, profile, loading } = useAuth();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const supabase = createClient();

  // Close mobile menu on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.refresh();
  };

  return (
    <nav className="sticky top-0 z-50 w-full bg-[var(--color-dusty-lavender-950)] border-b border-[var(--color-vintage-grape-700)]/40 h-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex items-center justify-between">
        
        {/* Left: Logo & Desktop Nav */}
        <div className="flex items-center gap-8">
          <div className="flex items-center gap-3">
            <button 
              className="md:hidden p-1 text-[var(--color-slate-grey-400)] hover:text-[var(--color-dusty-lavender-50)] transition-ui"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            <Link href="/" className="font-heading font-bold text-[20px] tracking-tight text-[var(--color-dusty-lavender-50)]">
              TMC Archive
            </Link>
          </div>
          <div className="hidden md:flex gap-6">
            <NavLinks />
          </div>
        </div>

        {/* Right: Search & Auth (Always visible) */}
        <div className="flex items-center gap-3 md:gap-4">
          <button className="p-2 text-[var(--color-slate-grey-400)] hover:text-[var(--color-dusty-lavender-50)] transition-ui">
            <Search size={16} />
          </button>
          
          {!loading && (
            user ? (
              <div className="relative">
                <button 
                  onClick={() => setDropdownOpen(!dropdownOpen)}
                  className="flex items-center gap-2 focus:outline-none"
                >
                  <div className="w-8 h-8 rounded-full bg-[var(--color-vintage-grape-800)] border border-[var(--color-vintage-grape-700)] flex items-center justify-center text-[var(--color-dusty-lavender-50)] font-medium text-[13px]">
                    {profile?.username?.charAt(0).toUpperCase() || <UserIcon size={16} />}
                  </div>
                </button>

                {dropdownOpen && (
                  <div className="absolute right-0 mt-2 w-48 rounded-[8px] bg-[var(--color-dusty-lavender-900)] border border-[var(--color-vintage-grape-700)]/40 py-1 shadow-xl z-50">
                    <Link href={`/profile/${profile?.username}`} className="flex items-center gap-2 px-4 py-2 text-[14px] text-[var(--color-dusty-lavender-50)] hover:bg-[var(--color-vintage-grape-800)] transition-ui">
                      <UserIcon size={14} /> Profile
                    </Link>
                    <Link href="/settings" className="flex items-center gap-2 px-4 py-2 text-[14px] text-[var(--color-dusty-lavender-50)] hover:bg-[var(--color-vintage-grape-800)] transition-ui">
                      <Settings size={14} /> Settings
                    </Link>
                    <div className="h-px bg-[var(--color-vintage-grape-700)]/40 my-1" />
                    <button onClick={handleSignOut} className="w-full flex items-center gap-2 px-4 py-2 text-[14px] text-[var(--color-brown-red-400)] hover:bg-[var(--color-vintage-grape-800)] transition-ui text-left">
                      <LogOut size={14} /> Sign out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link href="/auth/login">
                <Button variant="secondary" size="sm" className="hidden md:inline-flex">Sign in</Button>
                <Button variant="secondary" size="sm" className="md:hidden px-2">Sign in</Button>
              </Link>
            )
          )}
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden absolute top-16 left-0 w-full bg-[var(--color-dusty-lavender-950)] border-b border-[var(--color-vintage-grape-700)]/40 p-4 flex flex-col gap-2 z-40 shadow-lg">
          <NavLinks />
        </div>
      )}
    </nav>
  );
}