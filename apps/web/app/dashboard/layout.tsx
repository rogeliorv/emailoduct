import Link from 'next/link';

import { Navbar } from '@/components/navbar';
import { SidebarNav } from '@/components/sidebar-nav';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 md:grid-cols-[220px_1fr]">
        <aside className="hidden md:block">
          <div className="sticky top-20 rounded-xl border bg-card">
            <div className="border-b px-3 py-2">
              <Link
                href="/dashboard"
                className="text-sm font-semibold tracking-tight"
              >
                Emailoduct
              </Link>
            </div>
            <SidebarNav />
          </div>
        </aside>
        <main className="min-w-0">{children}</main>
      </div>
    </div>
  );
}
