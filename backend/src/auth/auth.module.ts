import { Module } from '@nestjs/common';
import { JwtModule, JwtModuleOptions } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { JwtStrategy } from './strategies/jwt.strategy';
import { JwtAuthGuard } from './guards/jwt-auth.guard';

const jwtOptions: JwtModuleOptions = {
  secret: process.env.JWT_ACCESS_SECRET || 'meld-dev-access-secret',
  signOptions: {
    expiresIn: (process.env.JWT_ACCESS_TTL || '15m') as any,
  },
};

@Module({
  imports: [PassportModule.register({ defaultStrategy: 'jwt' }), JwtModule.register(jwtOptions)],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy, JwtAuthGuard],
  exports: [AuthService, JwtAuthGuard],
})
export class AuthModule {}
