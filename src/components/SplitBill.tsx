"use client";

import { useState } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { PlusCircle, Users } from "lucide-react";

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
import { Checkbox } from "@/components/ui/checkbox";
import { supabase } from "@/integrations/supabase/client";
import { Profile } from "@/types";
import { useAuth } from "@/hooks/useAuth";

const splitBillSchema = z.object({
  description: z.string().min(1, "Description is required."),
  amount: z.coerce.number().min(0.01, "Amount must be a positive number."),
  payer_id: z.string({ required_error: "You must select who paid." }),
  participant_ids: z.array(z.string()).refine((value) => value.length >= 1, {
    message: "You must select at least one participant.",
  }),
});

type SplitBillFormValues = z.infer<typeof splitBillSchema>;

interface SplitBillProps {
  profiles: Profile[];
  onDataChange: () => void;
}

export function SplitBill({ profiles, onDataChange }: SplitBillProps) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);

  const form = useForm<SplitBillFormValues>({
    resolver: zodResolver(splitBillSchema),
    defaultValues: {
      description: "",
      amount: 0,
      payer_id: user?.id,
      participant_ids: profiles.map(p => p.id),
    },
  });

  const onSubmit = async (values: SplitBillFormValues) => {
    const { description, amount, payer_id, participant_ids } = values;

    // 1. Create the main expense
    const { data: expenseData, error: expenseError } = await supabase
      .from("expenses")
      .insert({
        description,
        amount,
        user_id: payer_id,
        type: "room",
      })
      .select()
      .single();

    if (expenseError || !expenseData) {
      toast.error("Failed to create expense: " + expenseError?.message);
      return;
    }

    // 2. Create debts for each participant (except the payer)
    const share = amount / participant_ids.length;
    const debtsToCreate = participant_ids
      .filter((participantId) => participantId !== payer_id)
      .map((participantId) => ({
        user_id: participantId, // borrower
        lender_id: payer_id, // lender
        amount: share,
        source_expense_id: expenseData.id,
        status: 'active',
      }));

    if (debtsToCreate.length > 0) {
        const { error: debtsError } = await supabase.from("debts").insert(debtsToCreate);

        if (debtsError) {
            toast.error("Failed to create debts for participants: " + debtsError.message);
            // Consider rolling back the expense creation here if needed
            return;
        }
    }

    toast.success("Bill split successfully!");
    onDataChange();
    form.reset({
        description: "",
        amount: 0,
        payer_id: user?.id,
        participant_ids: profiles.map(p => p.id),
    });
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Users className="mr-2 h-4 w-4" /> Split Bill
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Split a Bill</DialogTitle>
          <DialogDescription>
            Create an expense and automatically split it between members.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., Pizza Night" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="amount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Total Amount</FormLabel>
                  <FormControl>
                    <Input type="number" step="0.01" placeholder="e.g., 50.00" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="payer_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Paid By</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl><SelectTrigger><SelectValue placeholder="Select who paid" /></SelectTrigger></FormControl>
                    <SelectContent>
                      {profiles.map(p => <SelectItem key={p.id} value={p.id}>{p.username}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="participant_ids"
              render={() => (
                <FormItem>
                  <div className="mb-4">
                    <FormLabel className="text-base">Split With</FormLabel>
                  </div>
                  <div className="space-y-2">
                  {profiles.map((item) => (
                    <FormField
                      key={item.id}
                      control={form.control}
                      name="participant_ids"
                      render={({ field }) => {
                        return (
                          <FormItem
                            key={item.id}
                            className="flex flex-row items-start space-x-3 space-y-0"
                          >
                            <FormControl>
                              <Checkbox
                                checked={field.value?.includes(item.id)}
                                onCheckedChange={(checked) => {
                                  return checked
                                    ? field.onChange([...field.value, item.id])
                                    : field.onChange(
                                        field.value?.filter(
                                          (value) => value !== item.id
                                        )
                                      )
                                }}
                              />
                            </FormControl>
                            <FormLabel className="font-normal">
                              {item.username}
                            </FormLabel>
                          </FormItem>
                        )
                      }}
                    />
                  ))}
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" className="w-full">
              Split Bill
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}