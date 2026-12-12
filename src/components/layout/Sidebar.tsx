import { useEffect } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { X } from 'lucide-react';
import {
  DASHBOARD_NAV_ITEM,
  FEATURE_NAV_ITEMS,
  SETTINGS_NAV_ITEM,
} from '../../config/navigation';
import type { NavItem } from '../../types/navigation';

export interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

function BrandMark() {
  return (
    <span
      className="w-8 h-8 rounded-lg bg-teal-500/15 border border-teal-400/30 text-teal-300 inline-flex items-center justify-center shrink-0"
      aria-hidden="true"
    >
      <svg
        width="16"
        height="16"
        viewBox="0 0 16 16"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M3 3.75L8 12.25L13 3.75"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="8" cy="4.25" r="1.25" fill="currentColor" />
      </svg>
    </span>
  );
}

function SidebarNavLink({
  item,
  onNavigate,
}: {
  item: NavItem;
  onNavigate?: () => void;
}) {
  const Icon = item.icon;

  return (
    <NavLink
      to={item.path}
      end={item.path === '/dashboard'}
      onClick={onNavigate}
      className={({ isActive }) =>
        `group flex items-center gap-3 px-3 min-h-[40px] rounded-lg text-sm whitespace-nowrap transition-colors duration-150 ${
          isActive
            ? 'bg-white/12 text-white font-semibold'
            : 'text-slate-300 font-medium hover:bg-white/6 hover:text-white'
        }`
      }
    >
      {({ isActive }) => (
        <>
          <Icon
            className={`w-4 h-4 shrink-0 transition-colors ${
              isActive
                ? 'text-teal-300'
                : 'text-slate-400 group-hover:text-slate-200'
            }`}
            aria-hidden="true"
          />
          <span className="truncate">{item.label}</span>
        </>
      )}
    </NavLink>
  );
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="flex flex-col h-full bg-[#0B162C] text-slate-100">
      <div className="h-16 px-4 flex items-center justify-between border-b border-white/10 shrink-0">
        <Link
          to="/dashboard"
          onClick={onNavigate}
          className="inline-flex items-center gap-2.5 text-white whitespace-nowrap shrink-0"
        >
          <BrandMark />
          <span className="font-display text-[15px] font-semibold tracking-tight">
            VIRELEO Assist
          </span>
        </Link>

        {onNavigate ? (
          <button
            type="button"
            onClick={onNavigate}
            aria-label="Close navigation menu"
            className="lg:hidden min-w-[44px] min-h-[44px] -mr-2 inline-flex items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      <nav
        aria-label="Primary navigation"
        className="flex-1 px-3 py-4 flex flex-col gap-1 overflow-y-auto"
      >
        <SidebarNavLink item={DASHBOARD_NAV_ITEM} onNavigate={onNavigate} />

        <div className="my-2 border-t border-white/10" role="separator" />

        {FEATURE_NAV_ITEMS.map((item) => (
          <SidebarNavLink key={item.id} item={item} onNavigate={onNavigate} />
        ))}
      </nav>

      <div className="px-3 py-3 border-t border-white/10 shrink-0">
        <SidebarNavLink item={SETTINGS_NAV_ITEM} onNavigate={onNavigate} />
      </div>
    </div>
  );
}

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-[#0B162C] bg-[#0B162C]">
        <div className="sticky top-0 h-screen">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile & tablet collapsible drawer */}
      {isOpen ? (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px]"
            onClick={onClose}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] h-full bg-[#0B162C] shadow-xl">
            <SidebarContent onNavigate={onClose} />
          </aside>
        </div>
      ) : null}
    </>
  );
}
