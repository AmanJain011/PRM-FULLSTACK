import { applyDecorators, Get, Post, Put, Patch, Delete, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';

interface ResponseOptions {
  status: HttpStatus;
  description: string;
  type?: any;
}

interface EndpointOptions {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  path?: string;
  summary: string;
  description?: string;
  statusCode?: HttpStatus;
  responses?: ResponseOptions[];
}

/**
 * Custom decorator for endpoints combining HTTP method, Status code, Operations metadata, 
 * and Swagger API responses to follow SOLID principles and clean up code clutter.
 */
export function PrmEndpoint(options: EndpointOptions) {
  const decorators: any[] = [];
  
  const HttpMethodDecorator = {
    GET: Get,
    POST: Post,
    PUT: Put,
    PATCH: Patch,
    DELETE: Delete,
  }[options.method];

  if (options.path) {
    decorators.push(HttpMethodDecorator(options.path));
  } else {
    decorators.push(HttpMethodDecorator());
  }

  const code = options.statusCode || (options.method === 'POST' ? HttpStatus.CREATED : HttpStatus.OK);
  decorators.push(HttpCode(code));

  decorators.push(
    ApiOperation({
      summary: options.summary,
      description: options.description,
    })
  );

  if (options.responses) {
    for (const resp of options.responses) {
      decorators.push(
        ApiResponse({
          status: resp.status,
          description: resp.description,
          type: resp.type,
        })
      );
    }
  }

  return applyDecorators(...decorators);
}
