"use client";

import { useAuth } from '@/hooks/useAuth';
import { useDashboard } from '@/context/DashboardContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export default function OverviewPage() {
  const { profile, session } = useAuth();
  const { expenses, debts, allProfiles, loading } = useDashboard();

  if (loading || !session) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Skeleton className="h-32" />
        <Skeleton className="h-32" />
        <Skeleton className="h-32" />
        <Skeleton className="h-32" />
        <Skeleton className="h-32" />
        <Skeleton className="h-32" />
      </div>
    );
  }

  const personalExpenses = expenses.filter(e => e.type === 'personal' && e.user_id === session.user.id);
  const roomExpenses = expenses.filter(e => e.type === 'room');
  const myDebts = debts.filter(d => d.user_id === session.user.id);
  const debtsOwedToMe = debts.filter(d => d.lender_id === session.user.id);
  const interMemberDebts = debts.filter(d => d.lender_id && d.user_id);

  const totalPersonalSpent = personalExpenses.reduce((sum, e) => sum + e.amount, 0);
  const totalBorrowed = myDebts.filter(d => d.status === 'active').reduce((sum, d) => sum + d.amount, 0);
  const totalLoanedOut = debtsOwedToMe.filter(d => d.status === 'active').reduce((sum, d) => sum + d.amount, 0);

  const availableFunds = (profile?.total_income ?? 0) + totalBorrowed;
  const totalOutflows = totalPersonalSpent + totalLoanedOut;
  const remainingPersonalBalance = availableFunds - totalOutflows;

  const totalRoomFunds = allProfiles.reduce((sum, p) => sum + (p.room_funds ?? 0), 0);
  const totalRoomSpent = roomExpenses.reduce((sum, e) => sum + e.amount, 0);
  
  const myContribution = profile?.room_funds ?? 0;
  const myRoomSpending = roomExpenses
    .filter(e => e.user_id === session?.user.id)
    .reduce((sum, e) => sum + e.amount, 0);

  const myLoanedToMembers = interMemberDebts
    .filter(d => d.lender_id === session.user.id && d.status === 'active')
    .reduce((sum, d) => sum + d.amount, 0);

  const myBorrowedFromMembers = interMemberDebts
    .filter(d => d.user_id === session.user.id && d.status === 'active')
    .reduce((sum, d) => sum + d.amount, 0);

  const myOverallRoomBalance = (myContribution + myBorrowedFromMembers) - (myRoomSpending + myLoanedToMembers);

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>My Available Funds</CardTitle>
            <CardDescription>Your base income plus money you've borrowed.</CardDescription>
          </CardHeader>
          <CardContent><p className="text-2xl font-bold">₹{availableFunds.toLocaleString()}</p></CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>My Total Outflows</CardTitle>
            <CardDescription>Your personal expenses plus money you've loaned out.</CardDescription>
          </CardHeader>
          <CardContent><p className="text-2xl font-bold text-red-500">₹{totalOutflows.toLocaleString()}</p></CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>My Remaining Balance</CardTitle>
            <CardDescription>Available funds minus total outflows.</CardDescription>
          </CardHeader>
          <CardContent><p className="text-2xl font-bold text-green-500">₹{remainingPersonalBalance.toLocaleString()}</p></CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Total Room Funds</CardTitle>
            <CardDescription>Total funds contributed by all members.</CardDescription>
          </CardHeader>
          <CardContent><p className="text-2xl font-bold">₹{totalRoomFunds.toLocaleString()}</p></CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Total Room Spent</CardTitle>
            <CardDescription>Total spent from room funds.</CardDescription>
          </CardHeader>
          <CardContent><p className="text-2xl font-bold text-red-500">₹{totalRoomSpent.toLocaleString()}</p></CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>My Overall Room Balance</CardTitle>
            <CardDescription>
              Your net cash position from room activities.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className={`text-2xl font-bold ${myOverallRoomBalance >= 0 ? 'text-green-500' : 'text-red-600'}`}>
              ₹{Math.abs(myOverallRoomBalance).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}