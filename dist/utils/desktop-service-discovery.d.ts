export interface DesktopServicePorts {
    broker: number;
    kswarm: number;
}
/** Per Desktop process: concurrent installations must never overwrite each other's endpoint. */
export declare function desktopServiceDiscoveryFile(): string;
export declare function configuredDesktopServicePorts(env?: NodeJS.ProcessEnv): DesktopServicePorts;
/** Hold both probes until selected, so the two endpoints cannot select the same port.
 * Sidecars accept port numbers rather than inherited sockets; a later bind race is
 * reported by startup health/identity checks or timeout, never by killing an unknown listener. */
export declare function prepareDesktopServicePorts(file?: string, env?: NodeJS.ProcessEnv): Promise<DesktopServicePorts>;
export declare function writeDesktopServicePorts(file: string, ports: DesktopServicePorts): void;
export declare function readDesktopServicePorts(file?: string): DesktopServicePorts;
export declare function desktopServiceUrl(name: keyof DesktopServicePorts, file?: string): string;
