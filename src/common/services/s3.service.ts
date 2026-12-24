import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  DeleteObjectsCommand,
  ListObjectsV2Command,
  ObjectCannedACL,
  GetObjectCommandOutput,
  DeleteObjectCommandOutput,
  DeleteObjectsCommandOutput,
  ListObjectsV2CommandOutput,
} from '@aws-sdk/client-s3';
import { Upload } from '@aws-sdk/lib-storage';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { StorageEnum, UploadEnums } from '../enums/storage.enums.js';

@Injectable()
export class S3Service {
  private APPLICATION_NAME: string;
  private AWS_ACCESS_KEY_ID: string;
  private AWS_BUCKET_NAME: string;
  private AWS_EXPIRES_IN: number;
  private AWS_REGION: string;
  private AWS_SECRET_ACCESS_KEY: string;
  private client: S3Client;
  constructor(private configService: ConfigService) {
    this.APPLICATION_NAME = this.configService.get<string>(
      'APPLICATION_NAME',
    ) as string;
    this.AWS_ACCESS_KEY_ID = this.configService.get<string>(
      'AWS_ACCESS_KEY_ID',
    ) as string;
    this.AWS_BUCKET_NAME = this.configService.get<string>(
      'AWS_BUCKET_NAME',
    ) as string;
    this.AWS_EXPIRES_IN = Number(
      this.configService.get<string>('AWS_EXPIRES_IN'),
    );
    this.AWS_REGION = this.configService.get<string>('AWS_REGION') as string;
    this.AWS_SECRET_ACCESS_KEY = this.configService.get<string>(
      'AWS_SECRET_ACCESS_KEY',
    ) as string;

    this.client = new S3Client({
      region: this.AWS_REGION,
      credentials: {
        accessKeyId: this.AWS_ACCESS_KEY_ID,
        secretAccessKey: this.AWS_SECRET_ACCESS_KEY,
      },
    });
  }

  private buildKey(path: string, name: string) {
    return `${this.APPLICATION_NAME}/${path}/${randomUUID()}__${name}`;
  }

  async uploadAsset({
    storageApproach = StorageEnum.MEMORY,
    Bucket = this.AWS_BUCKET_NAME,
    path = 'general',
    file,
    ACL = ObjectCannedACL.private,
    ContentType,
  }: {
    storageApproach?: StorageEnum;
    Bucket?: string;
    path?: string;
    file: Express.Multer.File;
    ACL?: ObjectCannedACL;
    ContentType?: string;
  }): Promise<string> {
    const Key = this.buildKey(path, file.originalname);
    const command = new PutObjectCommand({
      Bucket,
      Key,
      ACL,
      Body:
        storageApproach === StorageEnum.MEMORY
          ? file.buffer
          : createReadStream(file.path),
      ContentType: file.mimetype || ContentType,
    });
    await this.client.send(command);
    return Key;
  }

  async uploadLargeAsset({
    storageApproach = StorageEnum.DISK,
    Bucket = this.AWS_BUCKET_NAME,
    path = 'general',
    file,
    ACL = ObjectCannedACL.private,
    ContentType,
    partSize = 5,
  }: {
    storageApproach?: StorageEnum;
    Bucket?: string;
    path?: string;
    file: Express.Multer.File;
    ACL?: ObjectCannedACL;
    ContentType?: string;
    partSize?: number;
  }): Promise<string> {
    const upload = new Upload({
      client: this.client,
      params: {
        Bucket,
        Key: this.buildKey(path, file.originalname),
        ACL,
        Body:
          storageApproach === StorageEnum.MEMORY
            ? file.buffer
            : createReadStream(file.path),
        ContentType: file.mimetype || ContentType,
      },
      partSize: partSize * 1024 * 1024,
    });

    upload.on('httpUploadProgress', ({ loaded, total }) => {
      if (loaded && total) {
        console.log(`Upload: ${((loaded / total) * 100).toFixed(1)}%`);
      }
    });

    const result = await upload.done();
    if (!result.Key) {
      throw new BadRequestException('Fail to upload this asset');
    }
    return result.Key;
  }

  async uploadAssets({
    storageApproach = StorageEnum.MEMORY,
    uploadType = UploadEnums.SMALL,
    Bucket = this.AWS_BUCKET_NAME,
    path = 'general',
    files,
    ACL = ObjectCannedACL.private,
    ContentType,
  }: {
    storageApproach?: StorageEnum;
    uploadType?: UploadEnums;
    Bucket?: string;
    path?: string;
    files: Express.Multer.File[];
    ACL?: ObjectCannedACL;
    ContentType?: string;
  }): Promise<string[]> {
    const args = { storageApproach, ContentType, path, ACL, Bucket };
    return Promise.all(
      files.map((file) =>
        uploadType === UploadEnums.LARGE
          ? this.uploadLargeAsset({ ...args, file })
          : this.uploadAsset({ ...args, file }),
      ),
    );
  }

  async createPreSignedLink({
    Bucket = this.AWS_BUCKET_NAME,
    path = 'general',
    expiresIn = this.AWS_EXPIRES_IN,
    ContentType,
    OriginalName,
  }: {
    Bucket?: string;
    path?: string;
    expiresIn?: number;
    ContentType?: string;
    OriginalName: string;
  }) {
    const Key = this.buildKey(path, OriginalName);
    const command = new PutObjectCommand({ Bucket, Key, ContentType });
    const url = await getSignedUrl(this.client, command, { expiresIn });
    return { url, Key };
  }

  async getAsset({
    Bucket = this.AWS_BUCKET_NAME,
    Key,
  }: {
    Bucket?: string;
    Key: string;
  }): Promise<GetObjectCommandOutput> {
    return this.client.send(new GetObjectCommand({ Bucket, Key }));
  }

  async getAssetUrl({
    Bucket = this.AWS_BUCKET_NAME,
    Key,
    expiresIn = this.AWS_EXPIRES_IN,
    download,
    fileName,
  }: {
    Bucket?: string;
    Key: string;
    expiresIn?: number;
    download?: string;
    fileName?: string;
  }): Promise<string> {
    const command = new GetObjectCommand({
      Bucket,
      Key,
      ResponseContentDisposition:
        download === 'true'
          ? `attachment; filename="${fileName || Key.split('/').pop()}"`
          : undefined,
    });
    return getSignedUrl(this.client, command, { expiresIn });
  }

  async deleteFile({
    Bucket = this.AWS_BUCKET_NAME,
    Key,
  }: {
    Bucket?: string;
    Key: string;
  }): Promise<DeleteObjectCommandOutput> {
    return this.client.send(new DeleteObjectCommand({ Bucket, Key }));
  }

  async deleteFiles({
    Bucket = this.AWS_BUCKET_NAME,
    Keys,
  }: {
    Bucket?: string;
    Keys: { Key: string }[];
  }): Promise<DeleteObjectsCommandOutput> {
    return this.client.send(
      new DeleteObjectsCommand({
        Bucket,
        Delete: { Objects: Keys, Quiet: false },
      }),
    );
  }

  async listFolderDir({
    Bucket = this.AWS_BUCKET_NAME,
    Prefix,
  }: {
    Bucket?: string;
    Prefix: string;
  }): Promise<ListObjectsV2CommandOutput> {
    return this.client.send(
      new ListObjectsV2Command({
        Bucket,
        Prefix: `${this.APPLICATION_NAME}/${Prefix}`,
      }),
    );
  }

  async deleteFolderByPrefix({
    Bucket = this.AWS_BUCKET_NAME,
    Prefix,
  }: {
    Bucket?: string;
    Prefix: string;
  }): Promise<DeleteObjectsCommandOutput> {
    const result = await this.listFolderDir({ Bucket, Prefix });
    if (!result.Contents?.length) {
      throw new NotFoundException('There is no content to delete 🔔');
    }
    const Keys = result.Contents.map((ele) => ({ Key: ele.Key as string }));
    return this.deleteFiles({ Bucket, Keys });
  }
}
