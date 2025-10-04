"use client";

import { createContext, useState, useEffect, ReactNode, FC, useCallback, useContext, useMemo } from 'react';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Expense, Profile, Debt } from '@/types';

interface DashboardContextType {
  expenses: Expense[];
  debts: Debt[];
  allProfiles: Profile[];
  loading: boolean;
  fetchData: () => Promise<void>;
}

const DashboardContext = createContext<DashboardContextType | undefined>(undefined);

export const DashboardProvider: FC<{ children: ReactNode }> = ({ children }) => {
  const { session } = useAuth();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [debts, setDebts] = useState<Debt[]>([]);
  const [allProfiles, setAllProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    // Directly get the latest session to prevent stale data issues.
    const { data: { session: currentSession } } = await supabase.auth.getSession();
    if (!currentSession?.user) return;
    const userId = currentSession.user.id;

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
    }
  }, []);

  useEffect(() => {
    if (session) {
      fetchData().finally(() => {
        setLoading(false);
      });
    }
  }, [session, fetchData]);

  useEffect(() => {
    if (!session) return;

    const channel = supabase.channel('public-db-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'debts' }, () => fetchData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'expenses' }, () => fetchData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => fetchData())
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [session, fetchData]);

  const value = useMemo(() => ({
    expenses,
    debts,
    allProfiles,
    loading,
    fetchData,
  }), [expenses, debts, allProfiles, loading, fetchData]);

  return <DashboardContext.Provider value={value}>{children}</DashboardContext.Provider>;
};

export const useDashboard = () => {
  const context = useContext(DashboardContext);
  if (context === undefined) {
    throw new Error('useDashboard must be used within a DashboardProvider');
  }
  return context;
};