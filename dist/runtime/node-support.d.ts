export declare const MIN_NODE_VERSION = "22.22.1";
export declare const MIN_FIXED_NODE_26_VERSION = "26.15.1";
export declare function isNodeVersionAtLeast(version: string, minimum: string): boolean;
export declare function isAffectedNode26(version: string): boolean;
export declare function shouldBlockChatOnOldNode(input: {
    platform: string;
    version: string;
    print: boolean;
    json: boolean;
}): boolean;
export declare function oldNodeMessage(version: string): string;
