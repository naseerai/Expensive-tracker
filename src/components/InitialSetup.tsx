"use client";

import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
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
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";

const setupSchema = z.object({
  username: z.string().min(3, "Username must be at least 3 characters."),
  total_income: z.coerce.number().min(0, "Total income must be a positive number."),
  room_funds: z.coerce.number().min(0, "Room funds must be a positive number."),
});

type SetupFormValues = z.infer<typeof setupSchema>;

interface InitialSetupProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function InitialSetup({ open, onOpenChange }: InitialSetupProps) {
  const { user, refreshProfile } = useAuth();

  const form = useForm<SetupFormValues>({
    resolver: zodResolver(setupSchema),
    defaultValues: {
      username: "",
      total_income: 0,
      room_funds: 0,
    },
  });

  const onSubmit = async (values: SetupFormValues) => {
    if (!user) {
      toast.error("You must be logged in to update your profile.");
      return;
    }

    const profileData = {
      id: user.id,
      username: values.username,
      total_income: values.total_income,
      room_funds: values.room_funds,
      updated_at: new Date().toISOString(),
    };

    const { error } = await supabase
      .from("profiles")
      .upsert(profileData);

    if (error) {
      toast.error("Failed to save details: " + error.message);
    } else {
      toast.success("Your details have been saved!");
      await refreshProfile();
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Welcome! Let's get you set up.</DialogTitle>
          <DialogDescription>
            Please provide some initial details to get started. You can change these later.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="username"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Username</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., john_doe" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="total_income"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Total Monthly Income</FormLabel>
                  <FormControl>
                    <Input type="number" placeholder="e.g., 5000" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="room_funds"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Amount for Room Expenses</FormLabel>
                  <FormControl>
                    <Input type="number" placeholder="e.g., 500" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" className="w-full">
              Save and Continue
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}