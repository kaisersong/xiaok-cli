import type { TimedActionSourceEvent as Event } from './timed-action-source-types.js';
/** All still-present rows of the held original source. No business receipt or
 * automatic execution authorization can be obtained from these declarations. */
export declare function iterateCapturedSQLiteTimedActionSources(owner: object, token: object): Generator<Event, void, unknown>;
