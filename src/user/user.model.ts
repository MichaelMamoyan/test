import { Field, Float, Int, ObjectType } from '@nestjs/graphql';

// GraphQL object types (code-first): Nest builds the SDL from these classes.
//
// Money note: `balance` and `available` are declared as `Float`, NOT `Int`.
// Amounts have two decimals (e.g. 5423.68), so an `Int` field would fail to
// serialize them. `id` is the only truly integer field, so it is marked `Int`
// explicitly. This is why we do NOT enable `numberScalarMode: 'integer'`
// globally: that would turn every number into `Int` and break the amounts.

@ObjectType()
export class Account {
  @Field(() => Int)
  id!: number;

  @Field()
  currency!: string;

  @Field(() => Float)
  balance!: number;

  @Field(() => Float)
  available!: number;
}

@ObjectType()
export class User {
  @Field()
  name!: string;

  @Field(() => [Account])
  accounts!: Account[];
}
