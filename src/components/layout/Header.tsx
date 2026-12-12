import { Menu } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { getRouteMeta } from '../../config/navigation';
import { useAuth } from '../../context/AuthContext';
import { ButtonLink } from '../ui/Button';

export interface HeaderProps {
  onOpenSidebar: () => void;
}

export function Header({ onOpenSidebar }: HeaderProps) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const { title } = getRouteMeta(pathname);
  const isDashboard = pathname === '/dashboard';

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-sm border-b border-slate-200/90 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 shrink-0">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenSidebar}
          aria-label="Open navigation menu"
          className="lg:hidden min-w-[44px] min-h-[44px] -ml-2 inline-flex items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer shrink-0"
        >
          <Menu className="w-5 h-5" aria-hidden="true" />
        </button>

        <div className="flex items-center gap-2 text-sm min-w-0">
          <span className="hidden sm:inline text-slate-500 whitespace-nowrap shrink-0">
            VIRELEO Assist
          </span>
          <span
            className="hidden sm:inline text-slate-300 shrink-0"
            aria-hidden="true"
          >
            /
          </span>
          <span className="font-semibold text-slate-900 truncate">{title}</span>
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <Link
          to="/"
          className="hidden sm:inline-block text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors whitespace-nowrap"
        >
          Public Site
        </Link>

        {user ? (
          <button
            type="button"
            onClick={handleSignOut}
            className="text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap cursor-pointer"
          >
            Sign Out
          </button>
        ) : null}

        {isDashboard ? (
          <ButtonLink to="/conversations" variant="secondary" size="sm">
            View Conversations
          </ButtonLink>
        ) : (
          <ButtonLink to="/dashboard" variant="secondary" size="sm">
            Overview
          </ButtonLink>
        )}
      </div>
    </header>
  );
}
