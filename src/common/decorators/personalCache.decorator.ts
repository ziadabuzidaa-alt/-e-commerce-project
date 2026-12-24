import { SetMetadata } from '@nestjs/common';

export const personalCacheName = 'personalCacheName';
export const personalCache = (value: boolean = false) => {
  return SetMetadata(personalCacheName, value);
};
