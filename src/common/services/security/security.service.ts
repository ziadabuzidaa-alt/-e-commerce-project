import { Injectable, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { compare, hash } from 'bcrypt';
import crypto from 'node:crypto';

@Injectable()
export class SecurityService {
  private readonly encKey: Buffer;
  private readonly ivLength: number;
  private readonly saltRound: number;

  constructor(private readonly configService: ConfigService) {
    this.encKey = Buffer.from(
      this.configService.getOrThrow<string>('ENC_SECRET_KEY'),
      'hex',
    );
    const iv = parseInt(String(this.configService.get('IV_LENGTH')), 10);
    this.ivLength = Number.isNaN(iv) ? 16 : iv;

    const salt = parseInt(String(this.configService.get('SALT_ROUND')), 10);
    this.saltRound = Number.isNaN(salt) ? 10 : salt;
  }

  generateHash = async ({
    plaintext,
    salt = this.saltRound,
  }: {
    plaintext: string;
    salt?: number;
  }): Promise<string> => {
    return await hash(plaintext, salt);
  };

  compareHash = async ({
    plaintext,
    ciphertext,
  }: {
    plaintext: string;
    ciphertext: string;
  }): Promise<boolean> => {
    return await compare(plaintext, ciphertext);
  };

  generateEncryption = (plaintext: string): string => {
    const iv = crypto.randomBytes(this.ivLength);
    const cipher = crypto.createCipheriv('aes-256-cbc', this.encKey, iv);

    let cipherText = cipher.update(plaintext, 'utf-8', 'hex');
    cipherText += cipher.final('hex');

    return `${iv.toString('hex')}:${cipherText}`;
  };

  generateDecryption = (cipherText: string): string => {
    const [iv, encryption] = cipherText.split(':');
    if (!iv || !encryption) {
      throw new BadRequestException('Invalid encryption parts');
    }

    try {
      const decipher = crypto.createDecipheriv(
        'aes-256-cbc',
        this.encKey,
        Buffer.from(iv, 'hex'),
      );
      let plaintext = decipher.update(encryption, 'hex', 'utf-8');
      plaintext += decipher.final('utf-8');
      return plaintext;
    } catch {
      throw new BadRequestException('Invalid encryption data');
    }
  };
}
