"use client";

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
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

    const expensesPromise = supabase
      .from('expenses')
      .select('*, profiles(username)')
      .order('created_at', { ascending: false });

    const profilesPromise = supabase.from('profiles').select('*');
    
    const debtsPromise = supabase
      .from('debts')
      .select('*, lender_profile:profiles!debts_lender_id_fkey(username), borrower_profile:profiles!public_debts_user_id_fkey(username)');

    const [expensesResult, profilesResult, debtsResult] = await Promise.all([expensesPromise, profilesPromise, debtsPromise]);

    if (expensesResult.error) console.error('Error fetching expenses:', expensesResult.error);
    else setExpenses((expensesResult.data as Expense[]) || []);

    if (profilesResult.error) console.error('Error fetching profiles:', profilesResult.error);
    else setAllProfiles((profilesResult.data as Profile[]) || []);

    if (debtsResult.error) console.error('Error fetching debts:', debtsResult.error);
    else setDebts((debtsResult.data as Debt[]) || []);

    setIsFetchingData(false);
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
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 mb-8">
          <Card><CardHeader><CardTitle>My Total Income</CardTitle></CardHeader><CardContent><p className="text-2xl font-bold">${profile.total_income?.toLocaleString() ?? '0'}</p></CardContent></Card>
          <Card><CardHeader><CardTitle>My Personal Spent</CardTitle></CardHeader><CardContent><p className="text-2xl font-bold text-red-500">${totalPersonalSpent.toLocaleString()}</p></CardContent></Card>
          <Card><CardHeader><CardTitle>My Remaining Balance</CardTitle></CardHeader><CardContent><p className="text-2xl font-bold text-green-500">${remainingPersonalBalance.toLocaleString()}</p></CardContent></Card>
          <Card><CardHeader><CardTitle>Total Room Funds</CardTitle></CardHeader><CardContent><p className="text-2xl font-bold">${totalRoomFunds.toLocaleString()}</p></CardContent></Card>
          <Card><CardHeader><CardTitle>Total Room Spent</CardTitle></CardHeader><CardContent><p className="text-2xl font-bold text-red-500">${totalRoomSpent.toLocaleString()}</p></CardContent></Card>
          <Card><CardHeader><CardTitle>Remaining Room Funds</CardTitle></CardHeader><CardContent><p className="text-2xl font-bold text-green-500">${remainingRoomFunds.toLocaleString()}</p></CardContent></Card>
        </div>
        
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3 mb-8">
          <div className="lg:col-span-3 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {isFetchingData ? <Skeleton className="h-64" /> : <ExpenseList expenses={personalExpenses} title="My Personal Expenses" currentUserId={session.user.id} onExpensesChanged={fetchData} />}
            {isFetchingData ? <Skeleton className="h-64" /> : <DebtList debts={myDebts} title="My Debts (What I Owe)" currentUserId={session.user.id} perspective="borrower" />}
            {isFetchingData ? <Skeleton className="h-64" /> : <DebtList debts={debtsOwedToMe} title="Debts Owed to Me" currentUserId={session.user.id} perspective="lender" />}
          </div>
          <div className="lg:col-span-3">
            {isFetchingData ? <Skeleton className="h-64" /> : <ExpenseList expenses={roomExpenses} title="Shared Room Expenses" currentUserId={session.user.id} onExpensesChanged={fetchData} />}
          </div>
        </div>

        <div className="mt-8">
          {isFetchingData ? <Skeleton className="h-80" /> : <RoomBalanceSummary profiles={allProfiles} roomExpenses={roomExpenses} interMemberDebts={interMemberDebts} />}
        </div>
        
      </main>
    </div>
  );
}