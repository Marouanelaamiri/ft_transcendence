import { Injectable } from "@nestjs/common";
import { AuthGuard } from "@nestjs/passport";

// AuthGuard("jwt") : This comes from @nestjs/passport.
//=> It creates a guard that uses Passport authentication with a strategy named "jwt".

// Passport is an authentication middleware framework.
// It supports different authentication strategies, such as:
// - Local authentication (username/password).
// - JWT authentication.
// - Google OAuth authentication.
// - Facebook authentication.

@Injectable()
export class JwtAuthGuard extends AuthGuard("jwt") {}
