import { Test, TestingModule } from "@nestjs/testing";
import { AuthService } from "./services/auth.service";
import { AuthAccountService } from "./services/auth-account.service";
import { TwoFactorService } from "./services/two-factor.service";
import { PasswordService } from "./services/password.service";
import { EmailVerificationService } from "./services/email-verification.service";

describe("AuthService", () => {
  let service: AuthService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: AuthAccountService,
          useValue: {},
        },
        {
          provide: TwoFactorService,
          useValue: {},
        },
        {
          provide: PasswordService,
          useValue: {},
        },
        {
          provide: EmailVerificationService,
          useValue: {},
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it("should be defined", () => {
    expect(service).toBeDefined();
  });
});