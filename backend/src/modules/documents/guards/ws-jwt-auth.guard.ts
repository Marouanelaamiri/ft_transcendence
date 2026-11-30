import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { WsException } from '@nestjs/websockets';
import * as passport from 'passport';
import { Socket } from 'socket.io';
import { PrismaService } from '../../../../prisma/prisma.service';

export type SocketUser = {
  id: string;
  name: string;
  expiresAt: number;
};

@Injectable()
export class WsJwtAuthGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  // Gateway connection middleware calls this before accepting a socket.
  async authenticate(client: Socket): Promise<SocketUser> {
    // const header = client.handshake.headers.authorization;
    // const headerToken = /^Bearer ([^\s]+)$/i.exec(header ?? '')?.[1];
    // const authToken: unknown = client.handshake.auth?.token;

    // // Browsers cannot set custom headers on WebSocket-only connections.
    // // Socket.IO's auth.token is an alternative, never a query-string token.
    // if ((header !== undefined && !headerToken)
    //   || (authToken !== undefined && headerToken !== undefined && authToken !== headerToken)) {
    //   throw new WsException('Invalid authentication credentials.');
    // }
    // const token = authToken !== undefined ? authToken : headerToken;
    // if (typeof token !== 'string' || !token.trim()) {
    //   throw new WsException('Authentication required.');
    // }

    const cookieHeader = client.handshake.headers.cookie;
    const token = cookieHeader
      ?.split(';')
      .map((cookie) => cookie.trim())
      .find((cookie) => cookie.startsWith('access_token='))
      ?.split('=')
      .slice(1)
      .join('=');

    if (!token) {
      throw new WsException('Authentication required.');
    }

    // Reuse Person 4's registered JwtStrategy, including its secret and expiry checks.
    const userId = await new Promise<string>((resolve, reject) => {
      passport.authenticate(
        'jwt',
        { session: false },
        (error: unknown, user: { userId?: unknown } | false) => {
          if (
            error ||
            !user ||
            typeof user.userId !== 'string' ||
            !user.userId.trim()
          ) {
            reject(new WsException('Invalid or expired access token.'));
            return;
          }
          resolve(user.userId);
        },
      )(
        // { headers: { authorization: `Bearer ${token}` } }, {}, () =>
        {
          headers: {
            cookie: client.handshake.headers.cookie || '',
          },
        },
        {},
        () => reject(new WsException('Authentication unavailable.')),
      );
    });

    // Decode only AFTER Passport has verified the token.
    const payload = new JwtService().decode<{ exp?: unknown }>(token);
    const exp = payload?.exp;
    if (
      typeof exp !== 'number' ||
      !Number.isSafeInteger(exp) ||
      !Number.isSafeInteger(exp * 1000) ||
      exp * 1000 <= Date.now()
    ) {
      throw new WsException('Invalid or expired access token.');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true },
    });
    if (!user || exp * 1000 <= Date.now()) {
      throw new WsException('Account unavailable or session expired.');
    }

    const identity = { id: user.id, name: user.name, expiresAt: exp * 1000 };
    client.data.user = identity;
    return identity;
  }

  assertAuthenticated(client: Socket): SocketUser {
    const user: SocketUser | undefined = client.data.user;
    if (!user || user.expiresAt <= Date.now()) {
      client.emit('system:error', {
        code: 'AUTH_EXPIRED',
        message: 'Session expired. Please sign in again.',
      });
      client.disconnect(true);
      throw new WsException('Authentication required. Please sign in again.');
    }
    return user;
  }

  canActivate(context: ExecutionContext): boolean {
    this.assertAuthenticated(context.switchToWs().getClient<Socket>());
    return true;
  }
}
