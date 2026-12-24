import { BadRequestException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { diskStorage, memoryStorage } from 'multer';
import type { Request } from 'express';
import { resolve } from 'path';
import { existsSync, mkdirSync } from 'fs';
import { IFile } from '../../interfaces/multer.interface.js';
import { tmpdir } from 'os';
import { StorageEnum } from '../../enums/storage.enums.js';
export const fileFeildValidation = {
  Image: ['image/jpeg', 'image/jpg', 'image/png'],
  video: ['video/mp4'],
};
export const cloudMulter = ({
  storageApproach = StorageEnum.MEMORY,
  validation = [],
  fileSize = 2,
}: {
  storageApproach?: StorageEnum;
  validation?: string[];
  fileSize?: number;
} = {}) => {
  return {
    storage:
      storageApproach === StorageEnum.MEMORY
        ? memoryStorage()
        : diskStorage({
            destination(
              req: Request,
              file: IFile,
              callback: (error: Error | null, destination: string) => void,
            ) {
              callback(null, tmpdir());
            },
            filename(
              req: Request,
              file: IFile,
              callback: (error: Error | null, filename: string) => void,
            ) {
              callback(null, `${randomUUID()}_${file.originalname}`);
            },
          }),

    fileFilter(req: Request, file: IFile, callback: Function) {
      if (validation.length && !validation.includes(file.mimetype)) {
        return callback(new BadRequestException('Invalid file format'));
      }
      return callback(null, true);
    },

    limits: { fileSize: fileSize * 1024 * 1024 },
  };
};

export const localMulter = ({
  validation = [],
  folder = 'public',
  fileSize = 2,
}: {
  validation?: string[];
  folder?: string;
  fileSize?: number;
} = {}) => {
  return {
    storage: diskStorage({
      destination(req: Request, file: IFile, callback: Function) {
        const fullPath = resolve(`./uploads/${folder}`);
        if (!existsSync(fullPath)) {
          mkdirSync(fullPath, { recursive: true });
        }
        return callback(null, fullPath);
      },
      filename(req: Request, file: IFile, callback: Function) {
        const uniqueFileName = randomUUID() + '_' + file.originalname;
        file.finalPath = `uploads/${folder}/${uniqueFileName}`;
        callback(null, uniqueFileName);
      },
    }),

    fileFilter(req: Request, file: IFile, callback: Function) {
      if (validation.length && !validation.includes(file.mimetype)) {
        return callback(new BadRequestException('Invalid file format'));
      }
      return callback(null, true);
    },
    limits: { fileSize: fileSize * 1024 * 1024 },
  };
};
