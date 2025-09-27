"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Profile, Expense, Debt } from "@/types";

interface RoomBalanceSummaryProps {
  profiles: Profile[];
  roomExpenses: Expense[];
  interMemberDebts: Debt[];
}

export function RoomBalanceSummary({ profiles, roomExpenses, interMemberDebts }: RoomBalanceSummaryProps) {
  const memberData = profiles.map((profile) => {
    const contribution = profile.room_funds ?? 0;
    
    const spent = roomExpenses
      .filter((expense) => expense.user_id === profile.id)
      .reduce((sum, expense) => sum + expense.amount, 0);

    const borrowed = interMemberDebts
      .filter((debt) => debt.user_id === profile.id && debt.status === 'active')
      .reduce((sum, debt) => sum + debt.amount, 0);

    const loaned = interMemberDebts
      .filter((debt) => debt.lender_id === profile.id && debt.status === 'active')
      .reduce((sum, debt) => sum + debt.amount, 0);

    const netBalance = (contribution + loaned) - (spent + borrowed);

    return {
      username: profile.username || "Unnamed User",
      contribution,
      spent,
      borrowed,
      loaned,
      netBalance,
    };
  });

  return (
    <Card className="md:col-span-2 lg:col-span-3">
      <CardHeader>
        <CardTitle>Room Balance Breakdown</CardTitle>
        <CardDescription>
          A complete summary of each member's financial standing in the room.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Member</TableHead>
              <TableHead className="text-right">Contributed</TableHead>
              <TableHead className="text-right">Spent</TableHead>
              <TableHead className="text-right">Loaned Out</TableHead>
              <TableHead className="text-right">Borrowed</TableHead>
              <TableHead className="text-right font-bold">Net Balance</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {memberData.map((member) => (
              <TableRow key={member.username}>
                <TableCell className="font-medium">{member.username}</TableCell>
                <TableCell className="text-right text-green-600">
                  +${member.contribution.toLocaleString()}
                </TableCell>
                <TableCell className="text-right text-red-600">
                  -${member.spent.toLocaleString()}
                </TableCell>
                <TableCell className="text-right text-green-600">
                  +${member.loaned.toLocaleString()}
                </TableCell>
                <TableCell className="text-right text-red-600">
                  -${member.borrowed.toLocaleString()}
                </TableCell>
                <TableCell
                  className={`text-right font-bold ${
                    member.netBalance >= 0 ? "text-blue-600" : "text-orange-600"
                  }`}
                >
                  ${member.netBalance.toLocaleString()}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <p className="text-xs text-muted-foreground mt-4">
          Net Balance = (Contributed + Loaned Out) - (Spent + Borrowed). A positive balance means the room owes the member money. A negative balance means the member owes the room.
        </p>
      </CardContent>
    </Card>
  );
}