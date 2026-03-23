import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard, Plug, Database, ScrollText, Clock, Zap,
} from 'lucide-react';

const nav = [
  { to: '/',             label: 'Dashboard',    icon: LayoutDashboard, exact: true },
  { to: '/integrations', label: 'Integrations', icon: Plug },
  { to: '/data',         label: 'Data',         icon: Database },
  { to: '/jobs',         label: 'Sync Jobs',    icon: Clock },
  { to: '/logs',         label: 'Logs',         icon: ScrollText },
];

export default function Sidebar() {
  return (
    <aside
      className="w-56 flex-shrink-0 flex flex-col bg-panel"
      style={{ borderRight: '1px solid var(--edge)' }}
    >
      {/* Logo */}
      <div className="p-5" style={{ borderBottom: '1px solid var(--edge)' }}>
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 bg-brand-600 rounded-lg flex items-center justify-center">
            <Zap className="w-4 h-4 text-white" strokeWidth={2.5} />
          </div>
          <span className="font-semibold text-sm tracking-tight text-ink">
            Int<span className="text-brand-500">Hub</span>
          </span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-3 space-y-0.5">
        {nav.map(({ to, label, icon: Icon, exact }) => (
          <NavLink
            key={to}
            to={to}
            end={exact}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all ${
                isActive
                  ? 'bg-brand-600/15 text-brand-500 font-medium'
                  : 'hover:bg-hover'
              }`
            }
            style={({ isActive }) => isActive ? {} : { color: 'var(--muted)' }}
          >
            <Icon className="w-4 h-4 flex-shrink-0" />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="p-4" style={{ borderTop: '1px solid var(--edge)' }}>
        <p className="text-[10px] text-center" style={{ color: 'var(--faint)' }}>
          made with <span className="text-red-500">♥</span> by Sukhleen Kaur
        </p>
      </div>
    </aside>
  );
}
