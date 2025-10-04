"use client";

import { useState, useEffect } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { PlusCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { supabase } from "@/integrations/supabase/client";
import { Profile } from "@/types";

const debtSchema = z.object({
  transaction_direction: z.enum(["borrowed", "loaned"], { required_error: "You must select a transaction type." }),
  amount: z.coerce.number().min(0.01, "Amount must be a positive number."),
  lender_type: z.enum(["member", "other"]).optional(),
  lender_id: z.string().optional(),
  lender_name: z.string().optional(),
  borrower_type: z.enum(["member", "other"]).optional(),
  borrower_id: z.string().optional(),
  borrower_name: z.string().optional(),
}).refine(data => {
    if (data.transaction_direction === 'borrowed') {
        if (data.lender_type === 'member') return !!data.lender_id;
        if (data.lender_type === 'other') return !!data.lender_name && data.lender_name.length > 0;
        return false;
    }
    if (data.transaction_direction === 'loaned') {
        if (data.borrower_type === 'member') return !!data.borrower_id;
        if (data.borrower_type === 'other') return !!data.borrower_name && data.borrower_name.length > 0;
        return false;
    }
    return true;
}, {
    message: "Participant information is required.",
    path: ["borrower_id"], // Generic path
});

type DebtFormValues = z.infer<typeof debtSchema>;

interface AddDebtProps {
  profiles: Profile[];
  onDataChange: () => void;
}

export function AddDebt({ profiles, onDataChange }: AddDebtProps) {
  const [open, setOpen] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  useEffect(() => {
    const getCurrentUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setCurrentUserId(user?.id || null);
    };
    getCurrentUser();
  }, []);

  const form = useForm<DebtFormValues>({
    resolver: zodResolver(debtSchema),
    defaultValues: {
      amount: 0,
      lender_type: "member",
      borrower_type: "member",
    },
  });

  const transactionDirection = form.watch("transaction_direction");
  const lenderType = form.watch("lender_type");
  const borrowerType = form.watch("borrower_type");

  const onSubmit = async (values: DebtFormValues) => {
    const { data: { session } } = await supabase.auth.getSession();

    if (!session?.user) {
      toast.error("You must be logged in to record a debt.");
      return;
    }

    let debtData;
    if (values.transaction_direction === 'borrowed') {
      debtData = {
        user_id: session.user.id,
        amount: values.amount,
        lender_id: values.lender_type === 'member' ? values.lender_id : null,
        lender_name: values.lender_type === 'other' ? values.lender_name : null,
      };
    } else { // loaned
      debtData = {
        user_id: values.borrower_type === 'member' ? values.borrower_id : null,
        borrower_name: values.borrower_type === 'other' ? values.borrower_name : null,
        amount: values.amount,
        lender_id: session.user.id,
      };
    }

    const { error } = await supabase.from("debts").insert(debtData);

    if (error) {
      toast.error("Failed to record debt: " + error.message);
    } else {
      toast.success("Debt recorded successfully!");
      onDataChange();
      form.reset();
      setOpen(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <PlusCircle className="mr-2 h-4 w-4" /> Add Debt
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Record a Debt</DialogTitle>
          <DialogDescription>
            Record money that was borrowed or loaned.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="transaction_direction"
              render={({ field }) => (
                <FormItem className="space-y-3">
                  <FormLabel>What happened?</FormLabel>
                  <FormControl>
                    <RadioGroup
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                      className="flex flex-col space-y-1"
                    >
                      <FormItem className="flex items-center space-x-3 space-y-0">
                        <FormControl><RadioGroupItem value="borrowed" /></FormControl>
                        <FormLabel className="font-normal">I received money (I am the borrower)</FormLabel>
                      </FormItem>
                      <FormItem className="flex items-center space-x-3 space-y-0">
                        <FormControl><RadioGroupItem value="loaned" /></FormControl>
                        <FormLabel className="font-normal">I gave money (I am the lender)</FormLabel>
                      </FormItem>
                    </RadioGroup>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {transactionDirection && (
              <>
                <FormField
                  control={form.control}
                  name="amount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Amount</FormLabel>
                      <FormControl>
                        <Input type="number" placeholder="e.g., 100.00" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {transactionDirection === 'borrowed' && (
                  <>
                    <FormField
                      control={form.control}
                      name="lender_type"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Received From (Lender)</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl><SelectTrigger><SelectValue placeholder="Select who you received from" /></SelectTrigger></FormControl>
                            <SelectContent>
                              <SelectItem value="member">Room Member</SelectItem>
                              <SelectItem value="other">Other</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    {lenderType === 'member' && (
                      <FormField
                        control={form.control}
                        name="lender_id"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Room Member</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl><SelectTrigger><SelectValue placeholder="Select a member" /></SelectTrigger></FormControl>
                              <SelectContent>
                                {profiles.filter(p => p.id !== currentUserId).map(profile => (
                                  <SelectItem key={profile.id} value={profile.id}>{profile.username}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    )}
                    {lenderType === 'other' && (
                      <FormField
                        control={form.control}
                        name="lender_name"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Lender's Name</FormLabel>
                            <FormControl><Input placeholder="e.g., Jane Doe" {...field} /></FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    )}
                  </>
                )}

                {transactionDirection === 'loaned' && (
                  <>
                    <FormField
                      control={form.control}
                      name="borrower_type"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Gave To (Borrower)</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl><SelectTrigger><SelectValue placeholder="Select who you gave to" /></SelectTrigger></FormControl>
                            <SelectContent>
                              <SelectItem value="member">Room Member</SelectItem>
                              <SelectItem value="other">Other</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    {borrowerType === 'member' && (
                      <FormField
                        control={form.control}
                        name="borrower_id"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Room Member</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl><SelectTrigger><SelectValue placeholder="Select a member" /></SelectTrigger></FormControl>
                              <SelectContent>
                                {profiles.filter(p => p.id !== currentUserId).map(profile => (
                                  <SelectItem key={profile.id} value={profile.id}>{profile.username}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    )}
                    {borrowerType === 'other' && (
                      <FormField
                        control={form.control}
                        name="borrower_name"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Borrower's Name</FormLabel>
                            <FormControl><Input placeholder="e.g., John Smith" {...field} /></FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    )}
                  </>
                )}
                <Button type="submit" className="w-full">Save Debt</Button>
              </>
            )}
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}