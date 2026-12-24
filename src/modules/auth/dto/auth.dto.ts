import {
  Allow,
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsStrongPassword,
  Matches,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';
import { IsMatch } from '../../../common/decorators/custom.decorator.js';
export class ResendConfirmEmailDto {
  @IsEmail() email!: string;
}

export class ConfirmEmailDto extends ResendConfirmEmailDto {
  @Matches(/^\d{6}$/, { message: 'OTP must be a 6 digit number' }) otp!: string;
}
export class SignupWithGmailDto {
  @MaxLength(50)
  @MinLength(3)
  @IsNotEmpty()
  idToken!: string;
}
export class LoginDto extends ResendConfirmEmailDto {
  @IsString()
  @IsStrongPassword(
    {
      minLength: 8,
      minLowercase: 1,
      minUppercase: 1,
      minNumbers: 1,
      minSymbols: 1,
    },
    {
      message:
        'Password must be at least 8 chars with uppercase, lowercase, number and symbol',
    },
  )
  password!: string;
}
export class SignupDto extends LoginDto {
  @MaxLength(50, { message: 'Username Is Required' })
  @MinLength(3, { message: 'Username Is Required' })
  @IsNotEmpty({ message: 'Username Is Required' })
  username!: string;
  @ValidateIf((data: any) => {
    return Boolean(data.password);
  })
  @IsMatch(['password'], {
    message: 'Password and Confirm Password must match',
  })
  confirmPassword!: string;
  @IsString()
  @IsOptional()
  phone?: string;
}
