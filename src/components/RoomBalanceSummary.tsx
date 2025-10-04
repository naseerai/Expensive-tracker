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
  const totalRoomExpenses = roomExpenses.reduce((sum, expense) => sum + expense.amount, 0);
  const numMembers = profiles.length > 0 ? profiles.length : 1;
  const fairShare = totalRoomExpenses / numMembers;

  const memberData = profiles.map((profile) => {
    const contribution = profile.room_funds ?? 0;
    
    const spent = roomExpenses
      .filter((expense) => expense.user_id === profile.id)
      .reduce((sum, expense) => sum + expense.amount, 0);
    
    const contributedToRoom = contribution + spent;

    const loanedToMembers = interMemberDebts
      .filter((debt) => debt.lender_id === profile.id && debt.status === 'active')
      .reduce((sum, debt) => sum + debt.amount, 0);

    const borrowedFromMembers = interMemberDebts
      .filter((debt) => debt.user_id === profile.id && debt.status === 'active')
      .reduce((sum, debt) => sum + debt.amount, 0);

    // Updated calculation based on cash flow: (inflows) - (outflows)
    const overallBalance = (contributedToRoom + borrowedFromMembers) - (fairShare + loanedToMembers);

    return {
      username: profile.username || "Unnamed User",
      contribution,
      spent,
      loanedToMembers,
      borrowedFromMembers,
      overallBalance,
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
              <TableHead className="text-right">Contributed Funds</TableHead>
              <TableHead className="text-right">Spent on Room</TableHead>
              <TableHead className="text-right">Loaned to Members</TableHead>
              <TableHead className="text-right">Borrowed from Members</TableHead>
              <TableHead className="text-right font-bold">Overall Balance</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {memberData.map((member) => (
              <TableRow key={member.username}>
                <TableCell className="font-medium">{member.username}</TableCell>
                <TableCell className="text-right">
                  ${member.contribution.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </TableCell>
                <TableCell className="text-right">
                  ${member.spent.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </TableCell>
                <TableCell className="text-right text-red-600">
                  -${member.loanedToMembers.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </TableCell>
                <TableCell className="text-right text-green-600">
                  +${member.borrowedFromMembers.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </TableCell>
                <TableCell
                  className={`text-right font-bold ${
                    member.overallBalance >= 0 ? "text-green-600" : "text-red-600"
                  }`}
                >
                  ${member.overallBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <p className="text-xs text-muted-foreground mt-4">
          Overall Balance = (Contributed Funds + Spent on Room + Borrowed) - (Fair Share of Expenses + Loaned). A positive balance indicates a net cash inflow (e.g., borrowing), while a negative balance indicates a net cash outflow (e.g., lending or spending).
        </p>
      </CardContent>
    </Card>
  );
}