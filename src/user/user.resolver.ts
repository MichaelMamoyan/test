import { Args, Query, Resolver } from '@nestjs/graphql';
import { User } from './user.model.js';
import { UserService } from './user.service.js';

@Resolver(() => User)
export class UserResolver {
  constructor(private readonly userService: UserService) {}

  // query { user(name: "Alice") { name accounts { id currency balance available } } }
  // Nullable: an unknown name returns null instead of erroring.
  @Query(() => User, { nullable: true })
  user(@Args('name') name: string): Promise<User | null> {
    return this.userService.getUser(name);
  }
}
