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
import { Profile, Expense } from "@/types";

interface RoomBalanceSummaryProps {
  profiles: Profile[];
  roomExpenses: Expense[];
}

export function RoomBalanceSummary({ profiles, roomExpenses }: RoomBalanceSummaryProps) {
  const totalRoomExpenses = roomExpenses.reduce((sum, expense) => sum + expense.amount, 0);
  const numMembers = profiles.length > 0 ? profiles.length : 1;
  const fairShare = totalRoomExpenses / numMembers;

  const memberData = profiles.map((profile) => {
    const contribution = profile.room_funds ?? 0;
    
    const spent = roomExpenses
      .filter((expense) => expense.user_id === profile.id)
      .reduce((sum, expense) => sum + expense.amount, 0);

    const totalPaid = contribution + spent;
    const netBalance = totalPaid - fairShare;

    return {
      username: profile.username || "Unnamed User",
      contribution,
      spent,
      totalPaid,
      fairShare,
      netBalance,
    };
  });

  return (
    <Card className="md:col-span-2 lg:col-span-3">
      <CardHeader>
        <CardTitle>Room Balance Breakdown</CardTitle>
        <CardDescription>
          A summary of who has paid what versus their fair share of total room expenses.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Member</TableHead>
              <TableHead className="text-right">Contributed Funds</TableHead>
              <TableHead className="text-right">Spent on Room</TableHead>
              <TableHead className="text-right">Total Paid</TableHead>
              <TableHead className="text-right">Fair Share</TableHead>
              <TableHead className="text-right font-bold">Net Balance</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {memberData.map((member) => (
              <TableRow key={member.username}>
                <TableCell className="font-medium">{member.username}</TableCell>
                <TableCell className="text-right">
                  ${member.contribution.toLocaleString()}
                </TableCell>
                <TableCell className="text-right">
                  ${member.spent.toLocaleString()}
                </TableCell>
                <TableCell className="text-right font-medium">
                  ${member.totalPaid.toLocaleString()}
                </TableCell>
                <TableCell className="text-right text-red-600">
                  -${member.fairShare.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </TableCell>
                <TableCell
                  className={`text-right font-bold ${
                    member.netBalance >= 0 ? "text-green-600" : "text-orange-600"
                  }`}
                >
                  ${member.netBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <p className="text-xs text-muted-foreground mt-4">
          Net Balance = (Contributed Funds + Spent on Room) - Fair Share. A positive balance means the room owes the member money. A negative balance means the member owes the room.
        </p>
      </CardContent>
    </Card>
  );
}