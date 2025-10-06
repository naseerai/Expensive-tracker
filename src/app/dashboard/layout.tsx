"use client";

import { useEffect, useState, ReactNode } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { DashboardProvider, useDashboard } from '@/context/DashboardContext';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { InitialSetup } from '@/components/InitialSetup';
import { AddExpense } from '@/components/AddExpense';
import { AddDebt } from '@/components/AddDebt';
import { SplitBill } from '@/components/SplitBill';
import { DashboardNav } from '@/components/DashboardNav';
import { ThemeToggle } from '@/components/theme-toggle';

function DashboardLayoutContent({ children }: { children: ReactNode }) {
  const { profile, loading: authLoading, signOut, session } = useAuth();
  const { allProfiles, fetchData } = useDashboard();
  const router = useRouter();
  const pathname = usePathname();
  const [isSetupModalOpen, setIsSetupModalOpen] = useState(false);

  useEffect(() => {
    if (!authLoading && !session) {
      router.push('/login');
    }
  }, [session, authLoading, router]);

  useEffect(() => {
    if (!authLoading && session) {
      if (!profile || !profile.username || profile.total_income === null) {
        setIsSetupModalOpen(true);
      }
    }
  }, [profile, authLoading, session]);

  if (authLoading || !session) {
    return (
      <div className="p-8">
        <Skeleton className="h-8 w-48 mb-8" />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-32" /> <Skeleton className="h-32" /> <Skeleton className="h-32" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 p-4 border-b">
        <h1 className="text-xl font-bold">Welcome, {profile?.username || 'User'}!</h1>
        <div className="flex flex-wrap items-center gap-2 self-end sm:self-auto">
          <AddExpense key={`add-expense-${pathname}`} onDataChange={fetchData} />
          <AddDebt key={`add-debt-${pathname}`} profiles={allProfiles} onDataChange={fetchData} />
          <SplitBill profiles={allProfiles} onDataChange={fetchData} />
          <Button onClick={signOut} variant="outline">Sign Out</Button>
          <ThemeToggle />
        </div>
      </header>
      <main className="flex-grow p-4 md:p-8">
        <InitialSetup open={isSetupModalOpen} onOpenChange={setIsSetupModalOpen} />
        <div className="space-y-4">
          <DashboardNav />
          {children}
        </div>
      </main>
    </div>
  );
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <DashboardProvider>
      <DashboardLayoutContent>{children}</DashboardLayoutContent>
    </DashboardProvider>
  );
}