'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import AuthModal from './AuthModal';
import NotificationsBell from './NotificationsBell';
import { CONTENT_WIDTH } from '@/lib/layout';
import { formatName } from '@/lib/names';
import { supabase } from '@/lib/supabase';

type ModalTab = 'signin' | 'signup';

const SECTIONS = [
  { href: '/', label: 'Roadmap' },
  { href: '/dps', label: 'DPS Calculator (beta)' },
];
const ROADMAP_PATHS = /^\/($|home|roadmap|view_roadmap|create_roadmap)/;

export default function Topbar() {
  const { user, loading, signOut } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [modalTab, setModalTab] = useState<ModalTab | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [name, setName] = useState<{ userId: string; value: string } | null>(
    null
  );

  // Se vuelve a leer al abrir el menú, por si cambió en el perfil
  useEffect(() => {
    if (!user || !dropdownOpen) return;
    supabase
      .from('profiles')
      .select('display_name')
      .eq('id', user.id)
      .single()
      .then(({ data }) => {
        if (data?.display_name) {
          setName({ userId: user.id, value: data.display_name });
        }
      });
  }, [user, dropdownOpen]);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleSignOut = async () => {
    setDropdownOpen(false);
    await signOut();
    router.push('/');
  };

  return (
    <>
      <nav className="w-full py-3 bg-zinc-900 border-b border-zinc-700 shadow-sm">
        <div
          className="relative flex items-center justify-between mx-auto"
          style={{ width: CONTENT_WIDTH }}
        >
          <div
            className="flex items-center"
            style={{ flexWrap: 'wrap', columnGap: 32, rowGap: 8 }}
          >
            <Link href="/">
              <span className="flex items-center gap-2 text-lg font-bold tracking-tight text-white cursor-pointer hover:text-amber-400 transition-colors">
                <img
                  src="/logo.svg"
                  alt="OSRS Roadmaps logo"
                  width={24}
                  height={24}
                  style={{ width: 50, height: 50 }}
                />
                OSRS - Roadmaps
              </span>
            </Link>

            <div className="flex" style={{ gap: 4 }}>
              {SECTIONS.map(section => {
                const active =
                  section.href === '/dps'
                    ? pathname.startsWith('/dps')
                    : ROADMAP_PATHS.test(pathname);
                return (
                  <Link
                    key={section.href}
                    href={section.href}
                    aria-current={active ? 'page' : undefined}
                    className="text-sm font-semibold transition-colors hover:text-white"
                    style={{
                      padding: '6px 14px',
                      borderRadius: 8,
                      whiteSpace: 'nowrap',
                      color: active ? '#fbbf24' : '#a1a1aa',
                      background: active ? '#27272a' : 'transparent',
                    }}
                  >
                    {section.label}
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="flex gap-3 items-center">
            <NotificationsBell />
            {!loading && (
              <>
                {user ? (
                  <>
                    {/* Profile icon + dropdown */}
                    <div ref={dropdownRef} className="relative ml-1">
                      <button
                        onClick={() => setDropdownOpen(o => !o)}
                        title={user.email ?? 'Profile'}
                        className="w-9 h-9 rounded-full bg-zinc-700 border-2 border-zinc-600 hover:border-amber-500 transition-colors flex items-center justify-center"
                      >
                        <svg
                          viewBox="0 0 24 24"
                          fill="currentColor"
                          className="w-5 h-5 text-zinc-300"
                        >
                          <path d="M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v2.4h19.2v-2.4c0-3.2-6.4-4.8-9.6-4.8z" />
                        </svg>
                      </button>

                      {dropdownOpen && (
                        <div className="absolute right-0 top-11 bg-zinc-800 border border-zinc-700 rounded-xl shadow-2xl w-52 py-1 z-50">
                          <div className="px-4 py-2.5 border-b border-zinc-700">
                            <p className="text-zinc-400 text-xs">Signed in as</p>
                            <p className="text-white text-xs font-medium mt-0.5 truncate">
                              {name?.userId === user.id
                                ? formatName(name.value)
                                : user.email}
                            </p>
                          </div>
                          <Link
                            href="/profile"
                            onClick={() => setDropdownOpen(false)}
                            className="block px-4 py-2.5 text-sm text-zinc-200 hover:bg-zinc-700 transition-colors"
                          >
                            Profile
                          </Link>
                          <button
                            onClick={handleSignOut}
                            className="w-full text-left px-4 py-2.5 text-sm text-red-400 hover:bg-zinc-700 transition-colors flex items-center gap-2"
                          >
                            <svg
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              className="w-4 h-4"
                            >
                              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                              <polyline points="16 17 21 12 16 7" />
                              <line x1="21" y1="12" x2="9" y2="12" />
                            </svg>
                            Sign Out
                          </button>
                        </div>
                      )}
                    </div>
                  </>
                ) : (
                  <>
                    <button
                      onClick={() => setModalTab('signin')}
                      className="px-4 py-2 rounded-md border border-zinc-500 text-zinc-200 text-sm font-medium hover:bg-zinc-700 transition-colors"
                    >
                      Login
                    </button>
                    <button
                      onClick={() => setModalTab('signup')}
                      className="px-4 py-2 rounded-md bg-amber-500 text-zinc-900 text-sm font-semibold hover:bg-amber-400 transition-colors"
                    >
                      Register
                    </button>
                  </>
                )}
              </>
            )}
          </div>
        </div>
      </nav>
      {modalTab && (
        <AuthModal initialTab={modalTab} onClose={() => setModalTab(null)} />
      )}
    </>
  );
}
