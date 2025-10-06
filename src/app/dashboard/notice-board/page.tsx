"use client";

import { useEffect, useState, useMemo } from 'react';
import { useDashboard } from '@/context/DashboardContext';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/useAuth';

interface SplitBillDebt {
  id: string;
  amount: number;
  borrower: { username: string | null } | null;
  lender: { username: string | null } | null;
}

interface SplitBillGroup {
  expense: {
    id: string;
    description: string;
    amount: number;
    payer: { username: string | null } | null;
  };
  debts: SplitBillDebt[];
}

export default function NoticeBoardPage() {
  const { session } = useAuth();
  const { loading: dashboardLoading, fetchData } = useDashboard();
  const [splits, setSplits] = useState<Record<string, SplitBillGroup>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSplits = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from('debts')
        .select(`
          id,
          amount,
          source_expense_id,
          borrower:profiles!user_id(username),
          lender:profiles!lender_id(username),
          expense:expenses!source_expense_id(id, description, amount, payer:profiles!user_id(username))
        `)
        .not('source_expense_id', 'is', null)
        .eq('status', 'active');

      if (error) {
        toast.error("Failed to fetch split bills: " + error.message);
        setSplits({});
      } else if (data) {
        const groupedSplits = data.reduce((acc: Record<string, SplitBillGroup>, debt: any) => {
          const expenseId = debt.source_expense_id;
          if (!expenseId || !debt.expense) return acc;

          if (!acc[expenseId]) {
            acc[expenseId] = {
              expense: debt.expense,
              debts: [],
            };
          }
          acc[expenseId].debts.push(debt);
          return acc;
        }, {});
        setSplits(groupedSplits);
      }
      setLoading(false);
    };

    if (session) {
      fetchSplits();
    }
  }, [session]);

  const handleMarkAsPaid = async (debtId: string) => {
    const { error } = await supabase
      .from('debts')
      .update({ status: 'paid' })
      .eq('id', debtId);

    if (error) {
      toast.error("Failed to update status: " + error.message);
    } else {
      toast.success("Debt marked as paid!");
      // Refetch all dashboard data to ensure consistency
      fetchData(); 
      // Also refetch local splits data for immediate UI update
      const updatedSplits = { ...splits };
      for (const expenseId in updatedSplits) {
        updatedSplits[expenseId].debts = updatedSplits[expenseId].debts.filter(d => d.id !== debtId);
        if (updatedSplits[expenseId].debts.length === 0) {
          delete updatedSplits[expenseId];
        }
      }
      setSplits(updatedSplits);
    }
  };

  const splitArray = useMemo(() => Object.values(splits), [splits]);

  if (loading || dashboardLoading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Skeleton className="h-64" />
        <Skeleton className="h-64" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (splitArray.length === 0) {
    return (
      <div className="text-center py-12">
        <h3 className="text-lg font-medium">All Clear!</h3>
        <p className="text-muted-foreground">There are no outstanding split bills.</p>
      </div>
    );
  }

  return (
    <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
      {splitArray.map(({ expense, debts }) => (
        <Card key={expense.id}>
          <CardHeader>
            <CardTitle>{expense.description}</CardTitle>
            <CardDescription>
              Total: ${expense.amount.toLocaleString()} | Paid by {expense.payer?.username || 'Unknown'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <h4 className="font-medium mb-2">Who Owes Money:</h4>
            <ul className="space-y-3">
              {debts.map((debt) => (
                <li key={debt.id} className="flex justify-between items-center">
                  <span>{debt.borrower?.username || 'Unknown'}</span>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary">${debt.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</Badge>
                    {session?.user.id === debt.lender?.id && (
                       <Button size="sm" variant="outline" onClick={() => handleMarkAsPaid(debt.id)}>
                         Mark Paid
                       </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}