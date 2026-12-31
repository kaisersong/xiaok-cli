import type { Command } from 'commander';
export declare function runYzjCli(args: string[]): Promise<number>;
export declare function registerYzjCliCommand(program: Command, options?: {
    run?: (args: string[]) => Promise<number>;
    setExitCode?: (code: number) => void;
}): void;
