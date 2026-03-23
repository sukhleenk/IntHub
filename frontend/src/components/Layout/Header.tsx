import type { Session } from '@supabase/supabase-js';
import { supabase } from '../../lib/supabase';
import { useTheme } from '../../lib/theme';
import { LogOut, Sun, Moon } from 'lucide-react';

interface Props {
  session: Session;
}

export default function Header({ session }: Props) {
  const { theme, toggle } = useTheme();

  const handleSignOut = async () => {
    await supabase.auth.signOut();
  };

  const email = session.user.email ?? 'User';
  const initials = email.slice(0, 2).toUpperCase();

  return (
    <header
      className="h-14 flex items-center justify-between px-6 flex-shrink-0 bg-panel"
      style={{ borderBottom: '1px solid var(--edge)' }}
    >
      <div className="flex items-center gap-2 text-sm" style={{ color: 'var(--muted)' }}>
        <span style={{ color: 'var(--faint)' }}>/</span>
        <span className="text-ink font-medium">Integration Hub</span>
      </div>

      <div className="flex items-center gap-2">
        {/* Theme toggle */}
        <button
          onClick={toggle}
          className="btn-ghost p-2 rounded-lg"
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {theme === 'dark'
            ? <Sun className="w-4 h-4" />
            : <Moon className="w-4 h-4" />}
        </button>

        {/* User */}
        <div className="flex items-center gap-2 text-sm pl-2" style={{ borderLeft: '1px solid var(--edge)', color: 'var(--muted)' }}>
          <div className="w-7 h-7 bg-brand-600 rounded-full flex items-center justify-center text-xs font-bold text-white">
            {initials}
          </div>
          <span className="hidden sm:block text-xs">{email}</span>
        </div>

        <button onClick={handleSignOut} className="btn-ghost p-2" title="Sign out">
          <LogOut className="w-3.5 h-3.5" />
        </button>
      </div>
    </header>
  );
}
