import { Module } from '@nestjs/common';
import { UserResolver } from './user.resolver.js';
import { UserService } from './user.service.js';

// PrismaService is provided by the global PrismaModule, so it is injectable
// here without importing anything extra.
@Module({
  providers: [UserResolver, UserService],
})
export class UserModule {}
