"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { InitialSetup } from './InitialSetup';

export function Dashboard() {
  const { profile, loading, signOut, session } = useAuth();
  const router = useRouter();
  const [isSetupModalOpen, setIsSetupModalOpen] = useState(false);

  useEffect(() => {
    if (!loading && !session) {
      router.push('/login');
    }
  }, [session, loading, router]);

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

  const remainingBalance = (profile?.total_income ?? 0) - 0; // Placeholder for total spent
  const remainingRoomFunds = (profile?.room_funds ?? 0) - 0; // Placeholder for room spent

  return (
    <div className="flex flex-col min-h-screen">
      <header className="flex justify-between items-center p-4 border-b">
        <h1 className="text-xl font-bold">Welcome, {profile?.username || 'User'}!</h1>
        <Button onClick={signOut} variant="outline">Sign Out</Button>
      </header>
      <main className="flex-grow p-4 md:p-8">
        <InitialSetup open={isSetupModalOpen} onOpenChange={setIsSetupModalOpen} />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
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
              <p className="text-2xl font-bold text-red-500">$0</p>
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
              <p className="text-2xl font-bold text-red-500">$0</p>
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
        {/* Notice Board will go here in a future step */}
      </main>
    </div>
  );
}