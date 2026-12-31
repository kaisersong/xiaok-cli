/** Keep internal reader handoffs raw: cooked reads can translate or lose Enter. */
export declare function retainRawInputModeForSession(): () => void;
/** Only for internal reader handoffs; external terminal owners must still set cooked mode. */
export declare function pauseInputForHandoff(): void;
