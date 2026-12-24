import { SetMetadata } from '@nestjs/common';

export const ttlName = 'ttl';
export const TTL = (seconds: number) => SetMetadata(ttlName, seconds);
