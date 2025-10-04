"use client";

import { useAuth } from '@/hooks/useAuth';
import { useDashboard } from '@/context/DashboardContext';
import { RoomBalanceSummary } from '@/components/RoomBalanceSummary';
import { ExpenseList } from '@/components/ExpenseList';
import { DebtList } from '@/components/DebtList';
import { Skeleton } from '@/components/ui/skeleton';

export default function RoomFinancesPage() {
  const { session } = useAuth();
  const { expenses, debts, allProfiles, loading, fetchData } = useDashboard();

  if (loading || !session) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-80" />
        <div className="grid gap-8 md:grid-cols-2">
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
        </div>
      </div>
    );
  }

  const roomExpenses = expenses.filter(e => e.type === 'room');
  const debtsOwedToMe = debts.filter(d => d.lender_id === session.user.id);
  const interMemberDebts = debts.filter(d => d.lender_id && d.user_id);

  return (
    <div className="space-y-4">
      <RoomBalanceSummary profiles={allProfiles} roomExpenses={roomExpenses} interMemberDebts={interMemberDebts} />
      <div className="grid gap-8 md:grid-cols-2">
        <ExpenseList expenses={roomExpenses} title="Shared Room Expenses" currentUserId={session.user.id} onDataChange={fetchData} />
        <DebtList debts={debtsOwedToMe} title="Debts Owed to Me" currentUserId={session.user.id} perspective="lender" onDataChange={fetchData} />
      </div>
    </div>
  );
}