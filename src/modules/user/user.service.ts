import { Injectable } from '@nestjs/common';
import { UserDocument } from '../../models/user.model.js';
import { IUser } from '../../common/interfaces/user.interface.js';
import { IFile } from '../../common/interfaces/multer.interface.js';
import { S3Service } from '../../common/services/s3.service.js';

@Injectable()
export class UserService {
  constructor(private readonly s3: S3Service) {}

  public profile = async (user: UserDocument): Promise<IUser> => {
    const data = user.toJSON() as IUser;
    if (data.profileImage && !data.profileImage.startsWith('http')) {
      data.profileImage = await this.s3.getAssetUrl({
        Key: data.profileImage,
      });
    }
    return data;
  };
  public profileImage = async (
    file: IFile,
    user: UserDocument,
  ): Promise<IUser> => {
    const oldImage = user.profileImage;
    user.profileImage = await this.s3.uploadAsset({
      file,
      path: `Users/profileImage/${user._id.toString()}`,
    });
    await user.save();
    if (oldImage && !oldImage.startsWith('http')) {
      await this.s3.deleteFile({ Key: oldImage });
    }
    const data = user.toJSON() as IUser;
    data.profileImage = await this.s3.getAssetUrl({
      Key: user.profileImage,
    });
    return data;
  };

  public coverImages = async (
    files: IFile[],
    user: UserDocument,
  ): Promise<IUser> => {
    const oldImages = user.coverImages;
    user.coverImages = await this.s3.uploadAssets({
      files,
      path: `Users/coverImages/${user._id.toString()}`,
    });
    await user.save();
    if (oldImages?.length) {
      await this.s3.deleteFiles({
        Keys: oldImages
          .filter((Key) => !Key.startsWith('http'))
          .map((Key) => ({ Key })),
      });
    }
    const data = user.toJSON() as IUser;
    data.coverImages = await Promise.all(
      user.coverImages!.map((Key) => this.s3.getAssetUrl({ Key })),
    );
    return data;
  };
}
