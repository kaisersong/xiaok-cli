export declare const STATUSLINE_FIELDS: {
    readonly model: "模型名称";
    readonly mode: "权限模式";
    readonly branch: "Git 分支";
    readonly tokens: "上下文使用比例";
    readonly cost: "估算费用";
    readonly project: "项目名称";
    readonly cwd: "当前目录";
    readonly 'session-id': "会话 ID";
    readonly version: "CLI 版本";
};
export type StatusBarField = keyof typeof STATUSLINE_FIELDS | 'session';
export declare const DEFAULT_STATUSLINE_FIELDS: StatusBarField[];
export declare function normalizeStatuslineFields(value: unknown): StatusBarField[];
export declare function statuslinePreferencePath(): string;
export declare function loadStatuslineConfiguration(cwd: string): {
    fields: StatusBarField[];
    legacy: boolean;
};
export declare function saveStatuslineFields(fields: StatusBarField[]): void;
