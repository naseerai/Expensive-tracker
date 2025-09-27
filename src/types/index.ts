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
}