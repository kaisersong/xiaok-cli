export declare const ENTERPRISE_CLI_PROVIDERS: readonly ["dingtalk", "feishu", "wecom"];
export type EnterpriseCliProvider = typeof ENTERPRISE_CLI_PROVIDERS[number];
export interface EnterpriseCliArtifact {
    version: string;
    urls: string[];
    checksum: string;
    format: 'tar.gz' | 'zip';
    entry: string;
    licenseEntry: string;
    noticeEntry?: string;
}
export declare const ENTERPRISE_CLI_COMMANDS: {
    readonly dingtalk: "dws";
    readonly feishu: "lark-cli";
    readonly wecom: "wecom-cli";
};
export declare function getEnterpriseCliArtifact(provider: EnterpriseCliProvider, platform: NodeJS.Platform, arch: string): EnterpriseCliArtifact | undefined;
