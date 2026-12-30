/** Bounded original byte windows; decoded original chunks go to the existing collector. */
export declare class BoundedShellOutput {
    private readonly limit;
    private decoder;
    private head;
    private tail;
    totalBytes: number;
    constructor(limit: number);
    get retainedBytes(): number;
    write(bytes: Buffer): string;
    end(): string;
    render(budget: number): string;
}
/** Whitespace-normalized streaming detector: independent of presentation truncation. */
export declare class WindowsElevationDetector {
    private tail;
    private lastSpace;
    write(text: string): boolean;
}
export declare function renderShellOutput(stdout: BoundedShellOutput, stderr: BoundedShellOutput, budget: number): string;
