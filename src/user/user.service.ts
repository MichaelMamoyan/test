import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { User } from './user.model.js';

// Amounts are doubles with at most two decimals (see the `wallet` skill).
// Round the final figures to two decimals to avoid float dust like 309.39999.
const round2 = (value: number): number => Math.round(value * 100) / 100;

@Injectable()
export class UserService {
  constructor(private readonly prisma: PrismaService) {}

  async getUser(name: string): Promise<User | null> {
    // One Prisma call loads the whole aggregate: the user, its accounts, and
    // for each account both sides of its transactions (incoming + outgoing).
    // Exact, case-sensitive match on `name` — "Alice" must not match the
    // decoy users "alice" or "Alice Jr".
    const user = await this.prisma.user.findFirst({
      where: { name },
      include: {
        accounts: {
          orderBy: { id: 'asc' },
          include: {
            incoming: true, // transactions where this account is account_to
            outgoing: true, // transactions where this account is account_from
          },
        },
      },
    });

    if (!user) {
      return null;
    }

    return {
      name: user.name,
      accounts: user.accounts.map((account) => {
        // A HELD transaction that already has a child (parent_id points at it)
        // is resolved: it was captured (COMPLETED child) or voided (FAILED
        // child). Only a HELD transaction WITHOUT a child is an active hold.
        // Collect the ids that appear as a parent among this account's rows.
        const resolvedHoldIds = new Set<number>();
        for (const tx of [...account.incoming, ...account.outgoing]) {
          if (tx.parentId !== null) {
            resolvedHoldIds.add(tx.parentId);
          }
        }

        let completedIn = 0; // settled money received
        let completedOut = 0; // settled money sent
        let activeHoldOut = 0; // pending outgoing authorisations

        for (const tx of account.incoming) {
          if (tx.status === 'COMPLETED') {
            completedIn += tx.amount;
          }
          // Incoming HELD money is NOT spendable yet → it affects neither
          // balance nor available. FAILED is ignored everywhere.
        }

        for (const tx of account.outgoing) {
          if (tx.status === 'COMPLETED') {
            completedOut += tx.amount;
          } else if (tx.status === 'HELD' && !resolvedHoldIds.has(tx.id)) {
            activeHoldOut += tx.amount;
          }
        }

        const balance = round2(completedIn - completedOut);
        const available = round2(balance - activeHoldOut);

        return {
          id: account.id,
          currency: account.currency,
          balance,
          available,
        };
      }),
    };
  }
}
