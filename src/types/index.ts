export interface Profile {
  id: string;
  username: string | null;
  avatar_url: string | null;
  updated_at: string | null;
  total_income: number | null;
  room_funds: number | null;
}

export interface Expense {
  id: string;
  user_id: string;
  description: string;
  amount: number;
  type: 'personal' | 'room';
  created_at: string;
  profiles?: { username: string | null }; // Optional profile for joined queries
  is_marked: boolean;
}

export interface Debt {
  id: string;
  user_id: string | null; // Can be null for external borrowers
  lender_id: string | null;
  lender_name: string | null;
  borrower_name: string | null; // For external borrowers
  amount: number;
  status: 'active' | 'paid';
  created_at: string;
  source_expense_id?: string | null;
  lender_profile?: { username: string | null }; // For debts from room members
  borrower_profile?: { username: string | null }; // For debts owed to you
  is_marked: boolean;
}