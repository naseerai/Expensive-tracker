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
import { Debt } from "@/types";
import { supabase } from "@/integrations/supabase/client";

interface DebtListProps {
  debts: Debt[];
  title: string;
  currentUserId: string;
  perspective: 'borrower' | 'lender';
  onDataChange: () => void;
}

export function DebtList({ debts, title, currentUserId, perspective, onDataChange }: DebtListProps) {
  const handleDelete = async (debtId: string) => {
    const { error } = await supabase.from("debts").delete().eq("id", debtId);
    if (error) {
      toast.error("Failed to delete debt: " + error.message);
    } else {
      toast.success("Debt deleted successfully!");
      onDataChange();
    }
  };

  const handleStatusChange = async (debt: Debt) => {
    const newStatus = debt.status === 'active' ? 'paid' : 'active';
    const { error } = await supabase.from('debts').update({ status: newStatus }).eq('id', debt.id);
     if (error) {
      toast.error("Failed to update status: " + error.message);
    } else {
      toast.success(`Debt marked as ${newStatus}!`);
      onDataChange();
    }
  }

  const handleMark = async (debt: Debt) => {
    const { error } = await supabase
      .from("debts")
      .update({ is_marked: !debt.is_marked })
      .eq("id", debt.id);

    if (error) {
      toast.error("Failed to update mark: " + error.message);
    } else {
      toast.success(`Debt ${!debt.is_marked ? 'marked' : 'unmarked'} for follow-up.`);
      onDataChange();
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        {debts.length === 0 ? (
          <p className="text-sm text-muted-foreground">No debts here.</p>
        ) : (
          <ul className="space-y-4">
            {debts.map((debt) => (
              <li key={debt.id} className="flex justify-between items-center">
                <div>
                  <p className="font-medium">
                    {perspective === 'borrower' 
                      ? debt.lender_name || debt.lender_profile?.username || 'Unknown Lender'
                      : debt.borrower_name || debt.borrower_profile?.username || 'Unknown Borrower'}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {new Date(debt.created_at).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="text-right">
                    <p className="font-bold">₹{debt.amount.toLocaleString()}</p>
                    <Badge variant={debt.status === 'paid' ? 'default' : 'secondary'}>
                      {debt.status}
                    </Badge>
                  </div>
                  
                  {(currentUserId === debt.lender_id || (!debt.lender_id && currentUserId === debt.user_id)) && (
                    <Button variant="outline" size="sm" onClick={() => handleStatusChange(debt)}>
                      Mark as {debt.status === 'active' ? 'Paid' : 'Active'}
                    </Button>
                  )}

                  {(currentUserId === debt.user_id || currentUserId === debt.lender_id) && (
                    <>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleMark(debt)}
                        className={debt.is_marked ? "text-blue-500 hover:text-blue-600" : ""}
                      >
                        <Flag className="h-4 w-4" />
                      </Button>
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
                              This action cannot be undone. This will permanently delete this debt record.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDelete(debt.id)}>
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