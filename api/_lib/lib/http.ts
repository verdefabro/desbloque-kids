export type ErrCode =
  | 'invalid-argument' | 'unauthenticated' | 'permission-denied' | 'not-found' | 'failed-precondition'
  | 'resource-exhausted' | 'unavailable' | 'internal' | 'reauth-required' | 'time-limit';
const STATUS: Record<ErrCode, number> = {
  'invalid-argument': 400, unauthenticated: 401, 'permission-denied': 403, 'not-found': 404, 'failed-precondition': 412,
  'resource-exhausted': 429, unavailable: 503, internal: 500, 'reauth-required': 401, 'time-limit': 403,
};
export class HttpsError extends Error {
  status: number;
  constructor(public code: ErrCode, message: string) { super(message); this.status = STATUS[code]; }
}
