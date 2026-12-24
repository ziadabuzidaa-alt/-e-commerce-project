import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { langEnums } from '../enums/user.enums.js';
import { IAuthReq } from '../interfaces/auth.interface.js';

@Injectable()
export class LanguageInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    if (context.getType() === 'http') {
      const req = context.switchToHttp().getRequest<IAuthReq>();

      const header = req.headers['accept-language']
        ?.split(',')[0]
        .split('-')[0]
        .toLowerCase();

      const supported = Object.values(langEnums) as string[];

      req.headers['accept-language'] =
        header && supported.includes(header)
          ? header
          : (req.credentials?.user?.lang ?? langEnums.en);
    }
    return next.handle();
  }
}
