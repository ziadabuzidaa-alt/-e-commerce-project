import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { LoginDto, SignupDto } from './dto/auth.dto.js';
import { IUser } from '../../common/interfaces/user.interface.js';
import { UserRepository } from '../../common/repository/user.repository.js';
import { EmailService } from '../../common/services/email/email.service.js';
import { CacheService } from '../../common/services/caching/cache.service.js';
import { SecurityService } from '../../common/services/security/security.service.js';
import { EmailEnum } from '../../common/enums/email.enums.js';
import { emailEvent } from '../../common/events/email.events.js';
import { createNumberOtp } from '../../common/utils/otp/otp.js';
import { ProviderEnum } from '../../common/enums/user.enums.js';
import { TokenService } from '../../common/services/security/token.service.js';
import { OAuth2Client, TokenPayload } from 'google-auth-library';
import { ConfigService } from '@nestjs/config';
import { LoginResponse } from './entities/auth.entity.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly userrepository: UserRepository,
    private readonly emailService: EmailService,
    private readonly redis: CacheService,
    private readonly securityService: SecurityService,
    private readonly token: TokenService,
    private readonly configServ: ConfigService,
  ) {}
  private async sendEmailOtp({
    email,
    subject = EmailEnum.CONFIRM_EMAIL,
    title = 'Confirm Email',
  }: {
    email: string;
    subject?: EmailEnum;
    title?: string;
  }) {
    const blockKey = this.redis.blockOtpKey({ email, subject });
    const otpKey = this.redis.otpKey({ email, subject });
    const maxKey = this.redis.maxAttemptOtpKey({ email, subject });
    const blockedTTL = await this.redis.ttl(blockKey);
    if (blockedTTL > 0) {
      throw new BadRequestException(
        `Sorry, you are blocked. Please try again after ${blockedTTL} seconds`,
      );
    }
    const remainingOtpTTL = await this.redis.ttl(otpKey);
    if (remainingOtpTTL > 0) {
      throw new BadRequestException(
        `Your OTP is still active. Try again after ${remainingOtpTTL} seconds`,
      );
    }

    const maxTrial = Number(await this.redis.get(maxKey)) || 0;
    if (maxTrial >= 3) {
      await this.redis.set({ key: blockKey, value: '1', ttl: 7 * 60 });
      await this.redis.deleteKey(maxKey);
      throw new BadRequestException('You have reached the max trial');
    }

    const code = await createNumberOtp();
    await this.redis.set({
      key: otpKey,
      value: await this.securityService.generateHash({ plaintext: `${code}` }),
      ttl: 120,
    });

    emailEvent.emit('sendEmail', async () => {
      await this.emailService.sendEmail({
        to: email,
        subject,
        html: this.emailService.emailTemplate({ code, title }),
      });
      const attempts = await this.redis.incr(maxKey);
      if (attempts === 1)
        await this.redis.expire({ key: maxKey, ttl: 10 * 60 });
    });
  }
  public login = async (
    inputs: LoginDto,
    issuer: string,
  ): Promise<LoginResponse> => {
    const { email, password } = inputs;
    const user = await this.userrepository.findOne({
      filter: { email, confirmEmail: { $exists: true } },
    });
    if (!user) {
      throw new NotFoundException('Invalid Login Credintials');
    }
    if (
      !(await this.securityService.compareHash({
        plaintext: password,
        ciphertext: user.password,
      }))
    ) {
      throw new NotFoundException('Invalid Login Credintials');
    }
    return await this.token.createLoginCredentials(user, issuer);
  };
  public signup = async (inputs: SignupDto): Promise<IUser> => {
    const { email, password, username, phone } = inputs;
    const checkUserExists = await this.userrepository.findOne({
      filter: { email },
      options: { lean: true },
    });
    if (checkUserExists) {
      throw new BadRequestException('User already exists');
    }
    const newUser = await this.userrepository.createOne({
      data: {
        email,
        password,
        username,
        phone,
      },
    });
    await this.sendEmailOtp({
      email,
      subject: EmailEnum.CONFIRM_EMAIL,
      title: 'Confirm Email',
    });
    return newUser;
  };
  public confirmEmail = async ({
    email,
    otp,
  }: {
    email: string;
    otp: string;
  }): Promise<void> => {
    const account = await this.userrepository.findOne({
      filter: {
        email,
        confirmEmail: { $exists: false },
        provider: ProviderEnum.SYSTEM,
      },
    });
    if (!account) throw new NotFoundException('No Matching Account');
    const hashOtp = await this.redis.get(this.redis.otpKey({ email }));
    if (!hashOtp) throw new NotFoundException('Expired OTP');
    if (
      !(await this.securityService.compareHash({
        plaintext: `${otp}`,
        ciphertext: hashOtp,
      }))
    ) {
      throw new ConflictException('Invalid OTP');
    }
    account.confirmEmail = new Date();
    await account.save();
    await this.redis.deleteKey(
      await this.redis.keys(this.redis.otpKey({ email })),
    );
  };
  public resendConfirmEmail = async ({
    email,
  }: {
    email: string;
  }): Promise<void> => {
    const user = await this.userrepository.findOne({
      filter: {
        email,
        confirmEmail: { $exists: false },
        provider: ProviderEnum.SYSTEM,
      },
    });
    if (!user) {
      throw new NotFoundException('Invalid Account');
    }
    await this.sendEmailOtp({
      email,
      subject: EmailEnum.CONFIRM_EMAIL,
      title: 're-Send Confirm Email',
    });
  };
  async verifyGoogleAccount(idToken: string): Promise<TokenPayload> {
    const client = new OAuth2Client();
    const ticket = await client.verifyIdToken({
      idToken,
      audience: this.configServ.get('AUDIENCE_CLIENT'),
    });
    const payload = ticket.getPayload();
    if (!payload?.email_verified) {
      throw new BadRequestException('Invalid token payload');
    }
    return payload;
  }
  async loginWithGmail(
    idToken: string,
    issuer: string,
  ): Promise<LoginResponse> {
    const payload = await this.verifyGoogleAccount(idToken);

    const user = await this.userrepository.findOne({
      filter: { email: payload.email as string, provider: ProviderEnum.GOOGLE },
    });
    if (!user) {
      throw new NotFoundException('User Not Found');
    }

    return await this.token.createLoginCredentials(user, issuer);
  }

  async signupWithGmail(
    idToken: string,
    issuer: string,
  ): Promise<{ status: Number; message: String; credentials: LoginResponse }> {
    const payload = await this.verifyGoogleAccount(idToken);

    const checkEmailExist = await this.userrepository.findOne({
      filter: { email: payload.email as string },
    });

    if (checkEmailExist) {
      if (checkEmailExist.provider !== ProviderEnum.GOOGLE) {
        throw new ConflictException('Invalid Login Provider');
      }
      return {
        status: 200,
        message: 'Done-login',
        credentials: await this.token.createLoginCredentials(
          checkEmailExist,
          issuer,
        ),
      };
    }

    const user = await this.userrepository.create({
      data: {
        firstName: payload.given_name as string,
        lastName: payload.family_name as string,
        email: payload.email as string,
        profileImage: payload.picture as string,
        confirmEmail: new Date(),
        provider: ProviderEnum.GOOGLE,
      },
    });

    return {
      status: 201,
      message: 'Done-signup',
      credentials: await this.token.createLoginCredentials(user, issuer),
    };
  }
}
