"use client";

import { useEffect, useState, useMemo, useCallback } from 'react';
import { useDashboard } from '@/context/DashboardContext';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/useAuth';
import { Debt, Expense } from '@/types';
import { Flag } from 'lucide-react';

interface SplitBillDebt extends Debt {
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
  const [individualDebts, setIndividualDebts] = useState<Debt[]>([]);
  const [markedExpenses, setMarkedExpenses] = useState<Expense[]>([]);
  const [markedDebts, setMarkedDebts] = useState<Debt[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchNoticeBoardData = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('debts')
      .select(`
        *,
        borrower:profiles!user_id(username),
        lender:profiles!lender_id(username),
        expense:expenses!source_expense_id(id, description, amount, payer:profiles!user_id(username))
      `)
      .eq('status', 'active');

    if (error) {
      toast.error("Failed to fetch debts: " + error.message);
    } else if (data) {
      const groupedSplits = data
        .filter((debt: any) => debt.source_expense_id && debt.expense)
        .reduce((acc: Record<string, SplitBillGroup>, debt: any) => {
          const expenseId = debt.source_expense_id;
          if (!acc[expenseId]) {
            acc[expenseId] = { expense: debt.expense, debts: [] };
          }
          acc[expenseId].debts.push(debt);
          return acc;
        }, {});
      
      const otherDebts = data.filter((debt: any) => !debt.source_expense_id);

      setSplits(groupedSplits);
      setIndividualDebts(otherDebts);
    }

    const { data: markedExpensesData, error: markedExpensesError } = await supabase
      .from('expenses')
      .select('*, profiles(username)')
      .eq('is_marked', true);

    if (markedExpensesError) {
      toast.error("Failed to fetch marked expenses: " + markedExpensesError.message);
    } else {
      setMarkedExpenses(markedExpensesData || []);
    }

    const { data: markedDebtsData, error: markedDebtsError } = await supabase
      .from('debts')
      .select('*, borrower:profiles!user_id(username), lender:profiles!lender_id(username)')
      .eq('is_marked', true);

    if (markedDebtsError) {
      toast.error("Failed to fetch marked debts: " + markedDebtsError.message);
    } else {
      setMarkedDebts(markedDebtsData || []);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    if (session) {
      fetchNoticeBoardData();
    }
  }, [session, fetchNoticeBoardData]);

  const handleMarkAsPaid = async (debtId: string) => {
    const { error } = await supabase
      .from('debts')
      .update({ status: 'paid' })
      .eq('id', debtId);

    if (error) {
      toast.error("Failed to update status: " + error.message);
    } else {
      toast.success("Debt marked as paid!");
      fetchData();
      fetchNoticeBoardData();
    }
  };

  const handleUnmark = async (type: 'expense' | 'debt', id: string) => {
    const table = type === 'expense' ? 'expenses' : 'debts';
    const { error } = await supabase
      .from(table)
      .update({ is_marked: false })
      .eq('id', id);

    if (error) {
      toast.error("Failed to unmark item: " + error.message);
    } else {
      toast.success("Item unmarked.");
      fetchData();
      fetchNoticeBoardData();
    }
  };

  const splitArray = useMemo(() => Object.values(splits), [splits]);
  const hasContent = splitArray.length > 0 || individualDebts.length > 0 || markedExpenses.length > 0 || markedDebts.length > 0;

  if (loading || dashboardLoading) {
    return (
      <div className="space-y-8">
        <Skeleton className="h-8 w-1/2" />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-48" /> <Skeleton className="h-48" />
        </div>
        <Skeleton className="h-8 w-1/3 mt-8" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  if (!hasContent) {
    return (
      <div className="text-center py-12">
        <h3 className="text-lg font-medium">All Clear!</h3>
        <p className="text-muted-foreground">There are no outstanding debts or marked items.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {(markedExpenses.length > 0 || markedDebts.length > 0) && (
        <div>
          <h2 className="text-2xl font-bold tracking-tight mb-4">Marked for Follow-up</h2>
          <Card>
            <CardContent className="pt-6">
              <ul className="space-y-4 divide-y">
                {markedExpenses.map(expense => (
                  <li key={`exp-${expense.id}`} className="flex justify-between items-center pt-4 first:pt-0">
                    <div>
                      <p className="font-medium">{expense.description} ({expense.type})</p>
                      <p className="text-sm text-muted-foreground">
                        Added by {expense.profiles?.username || 'Unknown'} on {new Date(expense.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">${expense.amount.toLocaleString()}</Badge>
                      <Button size="sm" variant="outline" onClick={() => handleUnmark('expense', expense.id)}>
                        <Flag className="mr-2 h-4 w-4" /> Unmark
                      </Button>
                    </div>
                  </li>
                ))}
                {markedDebts.map(debt => (
                  <li key={`debt-${debt.id}`} className="flex justify-between items-center pt-4 first:pt-0">
                    <div>
                      <p className="font-medium">
                        Debt: {(debt as any).borrower?.username || debt.borrower_name || 'Borrower'} owes {(debt as any).lender?.username || debt.lender_name || 'Lender'}
                      </p>
                      <div className="text-sm text-muted-foreground flex items-center gap-1.5">
                        <span>Status:</span>
                        <Badge variant={debt.status === 'paid' ? 'default' : 'secondary'}>{debt.status}</Badge>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">${debt.amount.toLocaleString()}</Badge>
                      <Button size="sm" variant="outline" onClick={() => handleUnmark('debt', debt.id)}>
                        <Flag className="mr-2 h-4 w-4" /> Unmark
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>
      )}

      {splitArray.length > 0 && (
        <div>
          <h2 className="text-2xl font-bold tracking-tight mb-4">Outstanding Split Bills</h2>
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
                          {session?.user.id === debt.lender_id && (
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
        </div>
      )}

      {individualDebts.length > 0 && (
        <div>
          <h2 className="text-2xl font-bold tracking-tight mb-4">Other Outstanding Debts</h2>
          <Card>
            <CardContent className="pt-6">
              <ul className="space-y-4 divide-y">
                {individualDebts.map((debt) => (
                  <li key={debt.id} className="flex justify-between items-center pt-4 first:pt-0">
                    <div>
                      <p className="font-medium">
                        {(debt as any).borrower?.username || debt.borrower_name || 'Unknown Borrower'} owes {(debt as any).lender?.username || debt.lender_name || 'Unknown Lender'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary">${debt.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</Badge>
                      {session?.user.id === debt.lender_id && (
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
        </div>
      )}
    </div>
  );
}