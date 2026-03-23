import { Outlet } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import Sidebar from './Sidebar';
import Header from './Header';

interface Props {
  session: Session;
}

export default function Layout({ session }: Props) {
  return (
    <div className="flex h-screen overflow-hidden bg-surface">
      <Sidebar />
      <div className="flex flex-col flex-1 overflow-hidden">
        <Header session={session} />
        <main className="flex-1 overflow-y-auto p-6 bg-surface">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
