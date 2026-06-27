import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  NotFoundException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { AuthTokensDto } from './dto/token-pairs.dto';

export interface JwtPayload {
  sub: string;
  email: string;
  isSuperadmin: boolean;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthTokensDto> {
    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (existing) {
      throw new ConflictException('Ya existe un usuario con ese email');
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        displayName: dto.displayName,
        passwordHash,
      },
    });

    return this.issueTokens(user.id, user.email, user.isSuperadmin, {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      isSuperadmin: user.isSuperadmin,
    });
  }

  async login(dto: LoginDto): Promise<AuthTokensDto> {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (!user || user.deletedAt) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    return this.issueTokens(user.id, user.email, user.isSuperadmin, {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      isSuperadmin: user.isSuperadmin,
    });
  }

  async refresh(refreshToken: string): Promise<AuthTokensDto> {
    let payload: JwtPayload;
    try {
      payload = this.jwt.verify(refreshToken, {
        secret: this.refreshSecret,
      });
    } catch {
      throw new UnauthorizedException('Refresh token inválido');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
    });
    if (!user || user.deletedAt) {
      throw new NotFoundException('Usuario no encontrado');
    }

    return this.issueTokens(user.id, user.email, user.isSuperadmin, {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      isSuperadmin: user.isSuperadmin,
    });
  }

  async getUserProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        displayName: true,
        isSuperadmin: true,
        mfaEnabled: true,
        createdAt: true,
      },
    });
    if (!user) throw new NotFoundException('Usuario no encontrado');
    return user;
  }

  async resolvePermissions(
    userId: string,
    scopeType?: 'ORGANIZATION' | 'PROJECT',
    scopeId?: string,
  ): Promise<string[]> {
    const assignments = await this.prisma.roleAssignment.findMany({
      where: {
        userId,
        ...(scopeType && scopeId
          ? { scopeType, scopeId }
          : {}),
      },
      include: { role: true },
    });
    const perms = new Set<string>();
    for (const a of assignments) {
      for (const p of a.role.permissions) perms.add(p);
    }
    return [...perms];
  }

  private issueTokens(
    userId: string,
    email: string,
    isSuperadmin: boolean,
    profile: AuthTokensDto['user'],
  ): AuthTokensDto {
    const payload: JwtPayload = { sub: userId, email, isSuperadmin };
    const accessToken = this.jwt.sign(payload, {
      secret: this.accessSecret,
      expiresIn: this.accessTtl as any,
    });
    const refreshToken = this.jwt.sign(payload, {
      secret: this.refreshSecret,
      expiresIn: this.refreshTtl as any,
    });
    return { accessToken, refreshToken, user: profile };
  }

  private get accessSecret(): string {
    return process.env.JWT_ACCESS_SECRET || 'meld-dev-access-secret';
  }
  private get refreshSecret(): string {
    return process.env.JWT_REFRESH_SECRET || 'meld-dev-refresh-secret';
  }
  private get accessTtl(): string {
    return process.env.JWT_ACCESS_TTL || '15m';
  }
  private get refreshTtl(): string {
    return process.env.JWT_REFRESH_TTL || '7d';
  }
}
