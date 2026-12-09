import type { ZodType } from 'zod';

export type RouteMethod = 'GET' | 'POST' | 'PUT';

export interface RouteTarget<Path extends string = string> {
  method: RouteMethod;
  path: Path;
}

export interface Route<
  Path extends string = string,
  Body extends ZodType | null = ZodType | null,
  Response extends ZodType = ZodType,
> extends RouteTarget<Path> {
  body: Body;
  response: Response;
}

export interface RouteRequest {
  method: string;
  segments: string[];
}

type ToRouteParamNames<Path extends string> = Path extends `${string}/:${infer Name}/${infer Rest}`
  ? Name | ToRouteParamNames<`/${Rest}`>
  : Path extends `${string}/:${infer Name}`
    ? Name
    : never;

export type RouteParams<Path extends string> = Record<ToRouteParamNames<Path>, string>;

export type RouteTable<Routes> = Record<keyof Routes, Route>;

export type RouteHandler<Target extends RouteTarget, Context, Answer> = (
  params: RouteParams<Target['path']>,
  context: Context,
) => Answer;

export type RouteHandlers<Routes extends RouteTable<Routes>, Context, Answer> = {
  [Key in keyof Routes]: RouteHandler<Routes[Key], Context, Answer>;
};

const PARAM_PREFIX = ':';

export function defineRoute<
  Path extends string,
  Body extends ZodType | null,
  Response extends ZodType,
>(route: Route<Path, Body, Response>): Route<Path, Body, Response> {
  return route;
}

export function defineStreamRoute<Path extends string>(
  target: RouteTarget<Path>,
): RouteTarget<Path> {
  return target;
}

export function toPathSegments(pathname: string): string[] {
  return pathname.split('/').filter(Boolean);
}

function toParamName(segment: string): string | null {
  return segment.startsWith(PARAM_PREFIX) ? segment.slice(PARAM_PREFIX.length) : null;
}

export function getRoutePath<Path extends string>(
  route: RouteTarget<Path>,
  params: RouteParams<Path>,
): string {
  const values: Partial<Record<string, string>> = params;
  return route.path
    .split('/')
    .map(segment => {
      const name = toParamName(segment);
      if (name === null) return segment;
      const value = values[name];
      if (value === undefined) throw new Error(`${route.path} needs a value for ${name}`);
      return encodeURIComponent(value);
    })
    .join('/');
}

function checkHasRouteParams<Target extends RouteTarget>(
  route: Target,
  params: Partial<Record<string, string>>,
): params is RouteParams<Target['path']> {
  return toPathSegments(route.path).every(segment => {
    const name = toParamName(segment);
    return name === null || params[name] !== undefined;
  });
}

export function matchRoute<Target extends RouteTarget>(
  route: Target,
  request: RouteRequest,
): RouteParams<Target['path']> | null {
  const template = toPathSegments(route.path);
  if (request.method !== route.method || template.length !== request.segments.length) return null;
  const params: Partial<Record<string, string>> = {};
  for (const [index, segment] of template.entries()) {
    const value = request.segments[index];
    const name = toParamName(segment);
    if (value === undefined || (name === null && segment !== value)) return null;
    if (name !== null) params[name] = value;
  }
  return checkHasRouteParams(route, params) ? params : null;
}

function countLiteralSegments(route: RouteTarget): number {
  return toPathSegments(route.path).filter(segment => toParamName(segment) === null).length;
}

function findRouteKey<Routes extends RouteTable<Routes>>(
  routes: Routes,
  request: RouteRequest,
): Extract<keyof Routes, string> | null {
  let found: Extract<keyof Routes, string> | null = null;
  let foundLiterals = -1;
  for (const key in routes) {
    const route = routes[key];
    const literals = countLiteralSegments(route);
    if (literals > foundLiterals && matchRoute(route, request) !== null) {
      found = key;
      foundLiterals = literals;
    }
  }
  return found;
}

export function dispatchRoute<Routes extends RouteTable<Routes>, Context, Answer>(
  routes: Routes,
  handlers: RouteHandlers<Routes, Context, Answer>,
  request: RouteRequest,
  context: Context,
): Answer | null {
  const key = findRouteKey(routes, request);
  if (key === null) return null;
  const params = matchRoute(routes[key], request);
  return params === null ? null : handlers[key](params, context);
}
