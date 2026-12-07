// Security limits. Values fixed by the SDD are marked; the others are recorded in
// docs/decisions-log.md (D-17 to D-19).

export const MAX_FAILED_LOGINS = 5; // UC-02
export const LOCK_MINUTES = 15; // UC-02

export const EMAIL_TOKEN_HOURS = 24; // FR-1.3 "time-limited" (D-17)
export const RESET_TOKEN_MINUTES = 60; // FR-1.6 (D-17)

// SEC-7 rate limiting (D-18). Counted per IP address in each 15-minute window.
export const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
export const API_RATE_LIMIT = 300;
export const AUTH_RATE_LIMIT = 20;
