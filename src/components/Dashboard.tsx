"use client";

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
  const [isFetchingData, setIsFetchingData] = useState(true);

  const fetchData = useCallback(async () => {
    if (!session?.user) return;
    setIsFetchingData(true);
    try {
      const expensesPromise = supabase
        .from('expenses')
        .select('*, profiles(username)')
        .order('created_at', { ascending: false });

      const profilesPromise = supabase.from('profiles').select('*');
      
      const debtsPromise = supabase
        .from('debts')
        .select('*, lender_profile:profiles!lender_id(username)');

      const [expensesResult, profilesResult, debtsResult] = await Promise.all([expensesPromise, profilesPromise, debtsPromise]);

      if (expensesResult.error) console.error('Error fetching expenses:', expensesResult.error);
      else setExpenses((expensesResult.data as Expense[]) || []);

      const profiles = (profilesResult.data as Profile[]) || [];
      setAllProfiles(profiles);

      if (debtsResult.error) {
        console.error('Error fetching debts:', debtsResult.error);
        setDebts([]);
      } else {
        const debtsData = (debtsResult.data as Debt[]) || [];
        const profilesById = new Map(profiles.map(p => [p.id, p]));
        
        const debtsWithBorrower: Debt[] = debtsData.map(debt => ({
          ...debt,
          borrower_profile: {
            username: profilesById.get(debt.user_id)?.username || 'Unknown'
          }
        }));
        setDebts(debtsWithBorrower);
      }
    } catch (error) {
      console.error("An unexpected error occurred during data fetch:", error);
    } finally {
      setIsFetchingData(false);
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
    if (profile && (!profile.total_income || !profile.username)) {
      setIsSetupModalOpen(true);
    }
  }, [profile]);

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

  if (loading || !session || !profile) {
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
  const interMemberDebts = debts.filter(d => d.lender_id);

  const totalPersonalSpent = personalExpenses.reduce((sum, e) => sum + e.amount, 0);
  const remainingPersonalBalance = (profile.total_income ?? 0) - totalPersonalSpent;

  const totalRoomFunds = allProfiles.reduce((sum, p) => sum + (p.room_funds ?? 0), 0);
  const totalRoomSpent = roomExpenses.reduce((sum, e) => sum + e.amount, 0);
  const remainingRoomFunds = totalRoomFunds - totalRoomSpent;

  return (
    <div className="flex flex-col min-h-screen">
      <header className="flex justify-between items-center p-4 border-b">
        <h1 className="text-xl font-bold">Welcome, {profile.username || 'User'}!</h1>
        <div className="flex items-center gap-4">
          <AddExpense onExpenseAdded={fetchData} />
          <AddDebt profiles={allProfiles} />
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
              <Card><CardHeader><CardTitle>My Total Income</CardTitle></CardHeader><CardContent><p className="text-2xl font-bold">${profile.total_income?.toLocaleString() ?? '0'}</p></CardContent></Card>
              <Card><CardHeader><CardTitle>My Personal Spent</CardTitle></CardHeader><CardContent><p className="text-2xl font-bold text-red-500">${totalPersonalSpent.toLocaleString()}</p></CardContent></Card>
              <Card><CardHeader><CardTitle>My Remaining Balance</CardTitle></CardHeader><CardContent><p className="text-2xl font-bold text-green-500">${remainingPersonalBalance.toLocaleString()}</p></CardContent></Card>
              <Card><CardHeader><CardTitle>Total Room Funds</CardTitle></CardHeader><CardContent><p className="text-2xl font-bold">${totalRoomFunds.toLocaleString()}</p></CardContent></Card>
              <Card><CardHeader><CardTitle>Total Room Spent</CardTitle></CardHeader><CardContent><p className="text-2xl font-bold text-red-500">${totalRoomSpent.toLocaleString()}</p></CardContent></Card>
              <Card><CardHeader><CardTitle>Remaining Room Funds</CardTitle></CardHeader><CardContent><p className="text-2xl font-bold text-green-500">${remainingRoomFunds.toLocaleString()}</p></CardContent></Card>
            </div>
          </TabsContent>
          <TabsContent value="personal" className="space-y-4">
            <div className="grid gap-8 md:grid-cols-2">
              {isFetchingData ? <Skeleton className="h-64" /> : <ExpenseList expenses={personalExpenses} title="My Personal Expenses" currentUserId={session.user.id} onExpensesChanged={fetchData} />}
              {isFetchingData ? <Skeleton className="h-64" /> : <DebtList debts={myDebts} title="My Debts (What I Owe)" currentUserId={session.user.id} perspective="borrower" onDebtsChanged={fetchData} />}
            </div>
          </TabsContent>
          <TabsContent value="room" className="space-y-4">
            {isFetchingData ? <Skeleton className="h-80" /> : <RoomBalanceSummary profiles={allProfiles} roomExpenses={roomExpenses} interMemberDebts={interMemberDebts} />}
            <div className="grid gap-8 md:grid-cols-2">
              {isFetchingData ? <Skeleton className="h-64" /> : <ExpenseList expenses={roomExpenses} title="Shared Room Expenses" currentUserId={session.user.id} onExpensesChanged={fetchData} />}
              {isFetchingData ? <Skeleton className="h-64" /> : <DebtList debts={debtsOwedToMe} title="Debts Owed to Me" currentUserId={session.user.id} perspective="lender" onDebtsChanged={fetchData} />}
            </div>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}