"use client";

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { InitialSetup } from './InitialSetup';
import { AddExpense } from './AddExpense';
import { ExpenseList } from './ExpenseList';
import { RoomBalanceSummary } from './RoomBalanceSummary';
import { AddDebt } from './AddDebt';
import { DebtList } from './DebtList';
import { Expense, Profile, Debt } from '@/types';

export function Dashboard() {
  const { profile, loading, signOut, session } = useAuth();
  const router = useRouter();
  const [isSetupModalOpen, setIsSetupModalOpen] = useState(false);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [debts, setDebts] = useState<Debt[]>([]);
  const [allProfiles, setAllProfiles] = useState<Profile[]>([]);
  const [isInitialLoad, setIsInitialLoad] = useState(true);

  const fetchData = useCallback(async () => {
    if (!session?.user) return;
    const userId = session.user.id;

    try {
      const { data: expensesData, error: expensesError } = await supabase
        .from('expenses')
        .select('*, profiles(username)')
        .or(`type.eq.room,and(type.eq.personal,user_id.eq.${userId})`)
        .order('created_at', { ascending: false });
      if (expensesError) throw expensesError;
      setExpenses(expensesData || []);

      const { data: profilesData, error: profilesError } = await supabase.from('profiles').select('*');
      if (profilesError) throw profilesError;
      const profiles = profilesData || [];
      setAllProfiles(profiles);

      const { data: debtsData, error: debtsError } = await supabase
        .from('debts')
        .select('*, lender_profile:profiles!lender_id(username)')
        .or(`user_id.eq.${userId},lender_id.eq.${userId}`);
      if (debtsError) throw debtsError;
      
      const profilesById = new Map(profiles.map(p => [p.id, p]));
      const debtsWithBorrower = (debtsData || []).map(debt => ({
        ...debt,
        borrower_profile: debt.user_id ? {
          username: profilesById.get(debt.user_id)?.username || 'Unknown'
        } : undefined
      }));
      setDebts(debtsWithBorrower);

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "An unknown error occurred.";
      console.error("An unexpected error occurred during data fetch:", error);
      toast.error(`Failed to load dashboard data: ${errorMessage}`);
    } finally {
      setIsInitialLoad(false);
    }
  }, [session]);

  useEffect(() => {
    if (!loading && !session) {
      router.push('/login');
    }
    if (session) {
      fetchData();
    }
  }, [session, loading, router, fetchData]);

  useEffect(() => {
    if (!loading && session) {
      if (!profile || !profile.username || profile.total_income === null) {
        setIsSetupModalOpen(true);
      }
    }
  }, [profile, loading, session]);

  useEffect(() => {
    if (!session) return;

    const channel = supabase.channel('public-db-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'debts' }, () => fetchData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'expenses' }, () => fetchData())
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [session, fetchData]);

  if (loading || !session) {
    return (
      <div className="p-8">
        <Skeleton className="h-8 w-48 mb-8" />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-32" /> <Skeleton className="h-32" /> <Skeleton className="h-32" />
        </div>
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
  
  const numMembers = allProfiles.length > 0 ? allProfiles.length : 1;
  const fairShare = totalRoomSpent / numMembers;

  const myContribution = profile?.room_funds ?? 0;
  const myRoomSpending = roomExpenses
    .filter(e => e.user_id === session?.user.id)
    .reduce((sum, e) => sum + e.amount, 0);
  const myContributedToRoom = myContribution + myRoomSpending;

  const myLoanedToMembers = interMemberDebts
    .filter(d => d.lender_id === session.user.id && d.status === 'active')
    .reduce((sum, d) => sum + d.amount, 0);

  const myBorrowedFromMembers = interMemberDebts
    .filter(d => d.user_id === session.user.id && d.status === 'active')
    .reduce((sum, d) => sum + d.amount, 0);

  const myOverallRoomBalance = (myContributedToRoom + myLoanedToMembers) - (fairShare + myBorrowedFromMembers);

  return (
    <div className="flex flex-col min-h-screen">
      <header className="flex justify-between items-center p-4 border-b">
        <h1 className="text-xl font-bold">Welcome, {profile?.username || 'User'}!</h1>
        <div className="flex items-center gap-4">
          <AddExpense onExpenseAdded={fetchData} />
          <AddDebt profiles={allProfiles} onDebtAdded={fetchData} />
          <Button onClick={signOut} variant="outline">Sign Out</Button>
        </div>
      </header>
      <main className="flex-grow p-4 md:p-8">
        <InitialSetup open={isSetupModalOpen} onOpenChange={setIsSetupModalOpen} />
        <Tabs defaultValue="overview" className="space-y-4">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="personal">Personal Finances</TabsTrigger>
            <TabsTrigger value="room">Room Finances</TabsTrigger>
          </TabsList>
          <TabsContent value="overview" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              <Card>
                <CardHeader>
                  <CardTitle>My Available Funds</CardTitle>
                  <CardDescription>Your base income plus money you've borrowed.</CardDescription>
                </CardHeader>
                <CardContent><p className="text-2xl font-bold">${availableFunds.toLocaleString()}</p></CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>My Total Outflows</CardTitle>
                  <CardDescription>Your personal expenses plus money you've loaned out.</CardDescription>
                </CardHeader>
                <CardContent><p className="text-2xl font-bold text-red-500">${totalOutflows.toLocaleString()}</p></CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>My Remaining Balance</CardTitle>
                  <CardDescription>Available funds minus total outflows.</CardDescription>
                </CardHeader>
                <CardContent><p className="text-2xl font-bold text-green-500">${remainingPersonalBalance.toLocaleString()}</p></CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Total Room Funds</CardTitle>
                  <CardDescription>Total funds contributed by all members.</CardDescription>
                </CardHeader>
                <CardContent><p className="text-2xl font-bold">${totalRoomFunds.toLocaleString()}</p></CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Total Room Spent</CardTitle>
                  <CardDescription>Total spent from room funds.</CardDescription>
                </CardHeader>
                <CardContent><p className="text-2xl font-bold text-red-500">${totalRoomSpent.toLocaleString()}</p></CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>My Overall Room Balance</CardTitle>
                  <CardDescription>
                    {myOverallRoomBalance >= 0 
                      ? "The net amount the group owes you." 
                      : "The net amount you owe the group."}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <p className={`text-2xl font-bold ${myOverallRoomBalance >= 0 ? 'text-green-500' : 'text-red-600'}`}>
                    ${Math.abs(myOverallRoomBalance).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </p>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
          <TabsContent value="personal" className="space-y-4">
            <div className="grid gap-8 md:grid-cols-2">
              {isInitialLoad ? <Skeleton className="h-64" /> : <ExpenseList expenses={personalExpenses} title="My Personal Expenses" currentUserId={session.user.id} onExpensesChanged={fetchData} />}
              {isInitialLoad ? <Skeleton className="h-64" /> : <DebtList debts={myDebts} title="My Debts (What I Owe)" currentUserId={session.user.id} perspective="borrower" onDebtsChanged={fetchData} />}
            </div>
          </TabsContent>
          <TabsContent value="room" className="space-y-4">
            {isInitialLoad ? <Skeleton className="h-80" /> : <RoomBalanceSummary profiles={allProfiles} roomExpenses={roomExpenses} interMemberDebts={interMemberDebts} />}
            <div className="grid gap-8 md:grid-cols-2">
              {isInitialLoad ? <Skeleton className="h-64" /> : <ExpenseList expenses={roomExpenses} title="Shared Room Expenses" currentUserId={session.user.id} onExpensesChanged={fetchData} />}
              {isInitialLoad ? <Skeleton className="h-64" /> : <DebtList debts={debtsOwedToMe} title="Debts Owed to Me" currentUserId={session.user.id} perspective="lender" onDebtsChanged={fetchData} />}
            </div>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}