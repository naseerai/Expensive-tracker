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
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Profile, Expense, Debt } from "@/types";

interface RoomBalanceSummaryProps {
  profiles: Profile[];
  roomExpenses: Expense[];
  interMemberDebts: Debt[];
}

export function RoomBalanceSummary({ profiles, roomExpenses, interMemberDebts }: RoomBalanceSummaryProps) {
  const profilesById = new Map(profiles.map(p => [p.id, p]));

  const memberData = profiles.map((profile) => {
    const contribution = profile.room_funds ?? 0;
    
    const spent = roomExpenses
      .filter((expense) => expense.user_id === profile.id)
      .reduce((sum, expense) => sum + expense.amount, 0);

    const loansMade = interMemberDebts.filter(
      (debt) => debt.lender_id === profile.id && debt.status === 'active'
    );
    const loanedToMembers = loansMade.reduce((sum, debt) => sum + debt.amount, 0);

    const loansReceived = interMemberDebts.filter(
      (debt) => debt.user_id === profile.id && debt.status === 'active'
    );
    const borrowedFromMembers = loansReceived.reduce((sum, debt) => sum + debt.amount, 0);

    const overallBalance = (contribution + borrowedFromMembers) - (spent + loanedToMembers);

    return {
      username: profile.username || "Unnamed User",
      contribution,
      spent,
      loanedToMembers,
      borrowedFromMembers,
      loansMade,
      loansReceived,
      overallBalance,
    };
  });

  return (
    <Card className="md-col-span-2 lg-col-span-3">
      <CardHeader>
        <CardTitle>Room Balance Breakdown</CardTitle>
        <CardDescription>
          A complete summary of each member's financial standing in the room.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <TooltipProvider>
          <div className="relative w-full overflow-auto">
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
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span className="cursor-help">
                            -${member.loanedToMembers.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </span>
                        </TooltipTrigger>
                        <TooltipContent>
                          {member.loansMade.length > 0 ? (
                            <ul className="text-sm space-y-1">
                              {member.loansMade.map(debt => (
                                <li key={debt.id}>
                                  Loaned ${debt.amount.toFixed(2)} to {profilesById.get(debt.user_id!)?.username || 'Unknown'}
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <p>No active loans to members.</p>
                          )}
                        </TooltipContent>
                      </Tooltip>
                    </TableCell>
                    <TableCell className="text-right text-green-600">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span className="cursor-help">
                            +${member.borrowedFromMembers.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </span>
                        </TooltipTrigger>
                        <TooltipContent>
                          {member.loansReceived.length > 0 ? (
                            <ul className="text-sm space-y-1">
                              {member.loansReceived.map(debt => (
                                <li key={debt.id}>
                                  Borrowed ${debt.amount.toFixed(2)} from {profilesById.get(debt.lender_id!)?.username || 'Unknown'}
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <p>No active borrowing from members.</p>
                          )}
                        </TooltipContent>
                      </Tooltip>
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
          </div>
        </TooltipProvider>
        <p className="text-xs text-muted-foreground mt-4">
          Overall Balance = (Contributed Funds + Borrowed) - (Spent on Room + Loaned). This reflects the member's net cash position.
        </p>
      </CardContent>
    </Card>
  );
}