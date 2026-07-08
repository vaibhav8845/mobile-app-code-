import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  meta?: any;
  timestamp: string;
}

@Injectable()
export class TransformInterceptor<T> implements NestInterceptor<T, ApiResponse<T>> {
  intercept(context: ExecutionContext, next: CallHandler): Observable<ApiResponse<T>> {
    return next.handle().pipe(
      map((data) => {
        if (data && typeof data === 'object' && 'success' in data) {
          return data;
        }

        if (Array.isArray(data)) {
          return {
            success: true,
            data,
            message: undefined,
            meta: undefined,
            timestamp: new Date().toISOString(),
          };
        }

        const { message, data: responseData, meta, ...rest } =
          typeof data === 'object' && data !== null ? data : { data };

        return {
          success: true,
          data: responseData !== undefined ? responseData : (Object.keys(rest).length ? rest : data),
          message: message || undefined,
          meta: meta || undefined,
          timestamp: new Date().toISOString(),
        };
      }),
    );
  }
}
