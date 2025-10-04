"use client";

import { useAuth } from '@/hooks/useAuth';
import { useDashboard } from '@/context/DashboardContext';
import { ExpenseList } from '@/components/ExpenseList';
import { DebtList } from '@/components/DebtList';
import { Skeleton } from '@/components/ui/skeleton';

export default function PersonalFinancesPage() {
  const { session } = useAuth();
  const { expenses, debts, loading, fetchData } = useDashboard();

  if (loading || !session) {
    return (
      <div className="grid gap-8 md:grid-cols-2">
        <Skeleton className="h-64" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  const personalExpenses = expenses.filter(e => e.type === 'personal' && e.user_id === session.user.id);
  const myDebts = debts.filter(d => d.user_id === session.user.id);

  return (
    <div className="space-y-4">
      <div className="grid gap-8 md:grid-cols-2">
        <ExpenseList expenses={personalExpenses} title="My Personal Expenses" currentUserId={session.user.id} onDataChange={fetchData} />
        <DebtList debts={myDebts} title="My Debts (What I Owe)" currentUserId={session.user.id} perspective="borrower" onDataChange={fetchData} />
      </div>
    </div>
  );
}