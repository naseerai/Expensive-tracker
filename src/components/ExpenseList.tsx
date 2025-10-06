"use client";

import { toast } from "sonner";
import { Trash2, Flag } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Expense } from "@/types";
import { supabase } from "@/integrations/supabase/client";
import { EditExpense } from "./EditExpense";

interface ExpenseListProps {
  expenses: Expense[];
  title: string;
  currentUserId?: string;
  onDataChange: () => void;
}

export function ExpenseList({ expenses, title, currentUserId, onDataChange }: ExpenseListProps) {
  const handleDelete = async (expenseId: string) => {
    const { error } = await supabase.from("expenses").delete().eq("id", expenseId);

    if (error) {
      toast.error("Failed to delete expense: " + error.message);
    } else {
      toast.success("Expense deleted successfully!");
      onDataChange();
    }
  };

  const handleMark = async (expense: Expense) => {
    const { error } = await supabase
      .from("expenses")
      .update({ is_marked: !expense.is_marked })
      .eq("id", expense.id);

    if (error) {
      toast.error("Failed to update mark: " + error.message);
    } else {
      toast.success(`Expense ${!expense.is_marked ? 'marked' : 'unmarked'} for follow-up.`);
      onDataChange();
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        {expenses.length === 0 ? (
          <p className="text-sm text-muted-foreground">No expenses yet.</p>
        ) : (
          <ul className="space-y-4">
            {expenses.map((expense) => (
              <li key={expense.id} className="flex justify-between items-center">
                <div>
                  <p className="font-medium">{expense.description}</p>
                  <p className="text-sm text-muted-foreground">
                    {new Date(expense.created_at).toLocaleDateString()}
                    {title.includes("Room") && ` by ${expense.profiles?.username || 'Unknown'}`}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="text-right">
                    <p className="font-bold">₹{expense.amount.toLocaleString()}</p>
                    <Badge variant={expense.type === 'room' ? 'destructive' : 'secondary'}>
                      {expense.type}
                    </Badge>
                  </div>
                  {currentUserId === expense.user_id && (
                    <>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleMark(expense)}
                        className={expense.is_marked ? "text-blue-500 hover:text-blue-600" : ""}
                      >
                        <Flag className="h-4 w-4" />
                      </Button>
                      <EditExpense expense={expense} onDataChange={onDataChange} />
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="ghost" size="icon" className="text-red-500">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                            <AlertDialogDescription>
                              This action cannot be undone. This will permanently delete this expense.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDelete(expense.id)}>
                              Delete
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}