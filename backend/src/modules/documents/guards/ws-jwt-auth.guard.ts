import { Injectable, type CanActivate, type ExecutionContext } from "@nestjs/common";
import { WsException } from "@nestjs/websockets";
import * as passport from "passport";
import type { Socket } from "socket.io";
import { PrismaService } from "../../../../prisma/prisma.service";
import { SessionSocketsService } from "src/modules/auth/session-socket.service";

export type SocketUser = {
  id: string;
  name: string;
  sid: string;
  expiresAt: number;
  avatarUrl: string | null;
};

type VerifiedIdentity = {
  userId: string;
  sid: string;
  exp: number;
};

@Injectable()
export class WsJwtAuthGuard implements CanActivate {
  constructor(
    private readonly prisma: PrismaService,
    private readonly sessionSockets: SessionSocketsService,
  ) {}

  // The gateway calls this in its Socket.IO handshake middleware.
  async authenticate(client: Socket): Promise<SocketUser> {
    const token = this.readAccessToken(client);
    if (!token) {
      throw new WsException("Authentication required.");
    }

    // Passport verifies the JWT through JwtStrategy. Reuse its verified
    // session ID and expiry instead of decoding the token again.
    const { userId, sid, exp } = await this.verifyAccessToken(token);
    const expiresAt = exp * 1000;

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, avatarUrl: true },
    });

    if (!user || expiresAt <= Date.now()) {
      throw new WsException("Account unavailable or session expired.");
    }

    // Keep sid on the server-side socket so logout can close this login's
    // sockets without closing other sessions belonging to the same user.
    const identity: SocketUser = { id: user.id, name: user.name, sid, expiresAt, avatarUrl: user.avatarUrl };
    client.data.user = identity;
    return identity;
  }

  // Call after the socket connects and before joining any protected room.
  registerConnection(client: Socket): Promise<SocketUser | null> {
    const user: SocketUser | undefined = client.data.user;

    if (!user || !client.connected) {
      if (client.connected) client.disconnect(true);
      return Promise.resolve(null);
    }

    // Track first so logout can close this socket even while the database
    // check is running. The check also catches a logout before tracking began.
    this.sessionSockets.track(user.sid, client);

    const ready = this.confirmActiveSession(client, user);
    // A client may send its first event as soon as it connects. The message
    // guard waits for this check instead of dropping that first event.
    client.data.sessionReady = ready;
    return ready;
  }

  assertAuthenticated(client: Socket): SocketUser {
    const user: SocketUser | undefined = client.data.user;
    if (!user || !client.connected || user.expiresAt <= Date.now()) {
      if (client.connected) {
        client.emit("system:error", {
          code: "AUTH_EXPIRED",
          message: "Session expired. Please sign in again.",
        });
        client.disconnect(true);
      }
      throw new WsException("Authentication required. Please sign in again.");
    }

    return user;
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const client = context.switchToWs().getClient<Socket>();
    const ready: Promise<SocketUser | null> | undefined = client.data.sessionReady;

    if (!ready || !(await ready) || !client.connected) return false;

    // Registration can wait on the database; this check also catches expiry
    // on later messages after the socket has already been registered.
    this.assertAuthenticated(client);
    return true;
  }

  private readAccessToken(client: Socket): string | undefined {
    const cookie = client.handshake.headers.cookie
      ?.split(";")
      .map((value) => value.trim())
      .find((value) => value.startsWith("access_token="));

    return cookie?.slice("access_token=".length);
  }

  private verifyAccessToken(token: string): Promise<VerifiedIdentity> {
    return new Promise((resolve, reject) => {
      passport.authenticate(
        "jwt",
        { session: false },
        (error: unknown, identity: Partial<Record<keyof VerifiedIdentity, unknown>> | false) => {
          if (
            error ||
            !identity ||
            typeof identity.userId !== "string" ||
            !identity.userId.trim() ||
            typeof identity.sid !== "string" ||
            !identity.sid.trim() ||
            typeof identity.exp !== "number" ||
            !Number.isSafeInteger(identity.exp) ||
            !Number.isSafeInteger(identity.exp * 1000) ||
            identity.exp * 1000 <= Date.now()
          ) {
            reject(new WsException("Invalid or expired session."));
            return;
          }

          resolve({
            userId: identity.userId,
            sid: identity.sid,
            exp: identity.exp,
          });
        },
      )({ cookies: { access_token: token } }, {}, () =>
        reject(new WsException("Authentication unavailable.")),
      );
    });
  }

  private async confirmActiveSession(
    client: Socket,
    user: SocketUser,
  ): Promise<SocketUser | null> {
    try {
      const session = await this.prisma.authSession.findFirst({
        where: {
          id: user.sid,
          userId: user.id,
          revokedAt: null,
          expiresAt: { gt: new Date() },
        },
        select: { expiresAt: true },
      });

      if (session && client.connected) {
        // Respect whichever expires first: the signed JWT or the session row.
        user.expiresAt = Math.min(user.expiresAt, session.expiresAt.getTime());
        if (user.expiresAt > Date.now()) return user;
      }
    } catch {
      // Without a verified active session, do not allow protected events.
    }

    if (client.connected) client.disconnect(true);
    return null;
  }
}
