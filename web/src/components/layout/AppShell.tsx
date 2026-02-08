import type { ReactNode } from 'react';
import { Sidebar } from './Sidebar';
import { useData } from '../../context/DataContext';

export function AppShell({ children }: { children: ReactNode }) {
  const { profile } = useData();

  return (
    <div className="flex h-full">
      <Sidebar profile={profile} />
      <main className="flex-1 overflow-hidden flex flex-col">
        {children}
      </main>
    </div>
  );
}
