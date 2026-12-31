/** Inventory original SDK failure/outcome data without formatting it. V8's
 * diagnostic stack getter may execute name/message getters: inspect only its
 * descriptor, never its formatted value.
 * This supplies no authority: the original owner retains the error and raws. */
export declare function retainSourceErrorTails(error: unknown, retain: (raw: unknown, kind: 'promise' | 'unknown') => void): void;
