import type { ActivityOwnerAddress } from './owner-protocol.js';
export type NativeSourceCredential = Readonly<{
    version: 1;
    rootHash: string;
    token: string;
}>;
export declare const nativeSourceCredentialPath: (address: ActivityOwnerAddress) => string;
/** Main reads only this independent, fixed private-root credential. */
export declare function readNativeSourceCredential(address: ActivityOwnerAddress): NativeSourceCredential;
/** Only the original host, after acquiring its original writer lock, creates
 * this file. Existing user/producer credentials and Native tokens never rotate. */
export declare function createNativeSourceCredential(address: ActivityOwnerAddress): NativeSourceCredential;
