import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { AuthService } from './auth.service.js';
import {
  ConfirmEmailDto,
  LoginDto,
  ResendConfirmEmailDto,
  SignupDto,
  SignupWithGmailDto,
} from './dto/auth.dto.js';
import type { Request, Response } from 'express';
@UsePipes(
  new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
  }),
)
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('signup')
  async signup(@Body() body: SignupDto) {
    const data = await this.authService.signup(body);
    return data;
  }

  @Post('confirmEmail')
  @HttpCode(HttpStatus.OK)
  async confirmEmail(@Body() body: ConfirmEmailDto) {
    return await this.authService.confirmEmail(body);
  }

  @Post('reSendConfirmEmail')
  @HttpCode(HttpStatus.OK)
  async reSendConfirmEmail(@Body() body: ResendConfirmEmailDto) {
    return await this.authService.resendConfirmEmail(body);
  }
  @HttpCode(200)
  @Post('login')
  async login(
    @Body()
    body: LoginDto,
    @Req() req: Request,
  ) {
    const user = await this.authService.login(
      body,
      `${req.protocol}://${req.host}`,
    );
    return user;
  }
  @Post('signup/gmail')
  async signupWithGmail(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Body() body: SignupWithGmailDto,
  ) {
    const { status, credentials } = await this.authService.signupWithGmail(
      body.idToken,
      `${req.protocol}://${req.host}`,
    );
    res.status(status as number);
    return { message: 'Done', data: credentials };
  }
  @Post('login/gmail')
  @HttpCode(HttpStatus.OK)
  async loginWithGmail(@Req() req: Request, @Body() body: SignupWithGmailDto) {
    const data = await this.authService.loginWithGmail(
      body.idToken,
      `${req.protocol}://${req.host}`,
    );
    return { message: 'Done', data };
  }
}
