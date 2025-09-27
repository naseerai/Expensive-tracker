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
import { Expense } from '@/types';

export function Dashboard() {
  const { profile, loading, signOut, session } = useAuth();
  const router = useRouter();
  const [isSetupModalOpen, setIsSetupModalOpen] = useState(false);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [isFetchingExpenses, setIsFetchingExpenses] = useState(true);

  const fetchExpenses = useCallback(async () => {
    if (!session?.user) return;
    setIsFetchingExpenses(true);
    const { data, error } = await supabase
      .from('expenses')
      .select('*, profiles(username)')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching expenses:', error);
    } else {
      setExpenses(data as Expense[] || []);
    }
    setIsFetchingExpenses(false);
  }, [session]);

  useEffect(() => {
    if (!loading && !session) {
      router.push('/login');
    }
    if (session) {
      fetchExpenses();
    }
  }, [session, loading, router, fetchExpenses]);

  useEffect(() => {
    if (profile && (!profile.total_income || !profile.username)) {
      setIsSetupModalOpen(true);
    }
  }, [profile]);

  if (loading || !session) {
    return (
      <div className="p-8">
        <Skeleton className="h-8 w-48 mb-8" />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
        </div>
      </div>
    );
  }

  const personalExpenses = expenses.filter(e => e.type === 'personal' && e.user_id === session.user.id);
  const roomExpenses = expenses.filter(e => e.type === 'room');

  const totalSpent = personalExpenses.reduce((sum, e) => sum + e.amount, 0);
  const roomSpent = roomExpenses.reduce((sum, e) => sum + e.amount, 0);

  const remainingBalance = (profile?.total_income ?? 0) - totalSpent;
  const remainingRoomFunds = (profile?.room_funds ?? 0) - roomSpent;

  return (
    <div className="flex flex-col min-h-screen">
      <header className="flex justify-between items-center p-4 border-b">
        <h1 className="text-xl font-bold">Welcome, {profile?.username || 'User'}!</h1>
        <div className="flex items-center gap-4">
          <AddExpense onExpenseAdded={fetchExpenses} />
          <Button onClick={signOut} variant="outline">Sign Out</Button>
        </div>
      </header>
      <main className="flex-grow p-4 md:p-8">
        <InitialSetup open={isSetupModalOpen} onOpenChange={setIsSetupModalOpen} />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 mb-8">
          <Card>
            <CardHeader>
              <CardTitle>Total Income</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">${profile?.total_income?.toLocaleString() ?? '0'}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Total Spent</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-red-500">${totalSpent.toLocaleString()}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Remaining Balance</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-green-500">${remainingBalance.toLocaleString()}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Room Funds</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">${profile?.room_funds?.toLocaleString() ?? '0'}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Room Expense Spent</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-red-500">${roomSpent.toLocaleString()}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Remaining Room Funds</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-green-500">${remainingRoomFunds.toLocaleString()}</p>
            </CardContent>
          </Card>
        </div>
        
        <div className="grid gap-8 md:grid-cols-2">
          {isFetchingExpenses ? <Skeleton className="h-64" /> : <ExpenseList expenses={personalExpenses} title="My Personal Expenses" currentUserId={session.user.id} onExpensesChanged={fetchExpenses} />}
          {isFetchingExpenses ? <Skeleton className="h-64" /> : <ExpenseList expenses={roomExpenses} title="Shared Room Expenses" currentUserId={session.user.id} onExpensesChanged={fetchExpenses} />}
        </div>
        
        {/* Notice Board will go here in a future step */}
      </main>
    </div>
  );
}