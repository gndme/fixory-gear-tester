export type MouseBounceTier = 'ok' | 'warn' | 'dbl' | 'drop';
export type MouseButtonFaultKind = 'dbl' | 'drop' | 'both';

export interface MouseBounceSample {
    /** Elapsed milliseconds from the previous pointer/mouse down to this down. */
    deltaDownMs: number;
    /** Elapsed milliseconds from the previous pointer/mouse up to this down (0 if unavailable/stale). */
    deltaFromUpMs: number;
    /** Duration in milliseconds the button was held on the previous press (0 if unavailable/cancelled). */
    prevHoldMs: number;
}

export interface MouseBounceResult {
    tier: MouseBounceTier;
    /** Milliseconds metric most relevant to this classification (Up->Down for release bounce/drop, otherwise Down->Down). */
    displayDeltaMs: number;
    /** Tag appended in log entries, or empty string for normal clicks. */
    logTag: string;
}

export const DBL_PRESS_MS = 45;
export const DBL_RELEASE_TAP_MS = 18;
export const DROP_HOLD_MIN_MS = 150;
export const DROP_GAP_MAX_MS = 20;
export const WARN_PRESS_MS = 65;
export const WARN_GAP_MS = 35;

/**
 * Resolves a DOM event timestamp onto the `performance.now()` clock domain.
 * Guards against browsers or synthetic events whose `timeStamp` uses epoch time or mismatched units.
 */
export function resolveHighResEventTimestamp(eventTimeStamp?: number): number {
    const perfNow = performance.now();
    if (
        typeof eventTimeStamp === 'number' &&
        Number.isFinite(eventTimeStamp) &&
        eventTimeStamp > 0 &&
        Math.abs(eventTimeStamp - perfNow) < 60_000
    ) {
        return eventTimeStamp;
    }
    return perfNow;
}

/**
 * Classifies a consecutive click interval into:
 * - `dbl`: Hard press double-click (< 45ms Down->Down) or rapid contact re-bounce after a tap (< 18ms Up->Down, hold < 150ms)
 * - `drop`: True hold/drag dropout (hold >= 150ms followed by < 20ms Up->Down self-reclosure)
 * - `warn`: Yellow fast-click advisory (45-65ms Down->Down or 18-35ms Up->Down); does not mark switch faulty
 * - `ok`: Normal click cadence
 */
export function classifyMouseBounce(sample: MouseBounceSample): MouseBounceResult {
    const { deltaDownMs, deltaFromUpMs, prevHoldMs } = sample;
    const validDown = Number.isFinite(deltaDownMs) && deltaDownMs > 0;
    const validGap = Number.isFinite(deltaFromUpMs) && deltaFromUpMs > 0;
    const hold = Number.isFinite(prevHoldMs) && prevHoldMs > 0 ? prevHoldMs : 0;

    if (validDown && deltaDownMs < DBL_PRESS_MS) {
        return {
            tier: 'dbl',
            displayDeltaMs: deltaDownMs,
            logTag: ' [LỖI CLICK ĐÚP]',
        };
    }

    if (hold >= DROP_HOLD_MIN_MS && validGap && deltaFromUpMs < DROP_GAP_MAX_MS) {
        return {
            tier: 'drop',
            displayDeltaMs: deltaFromUpMs,
            logTag: ' [LỖI TUỘT KÉO THẢ]',
        };
    }

    if (validGap && deltaFromUpMs < DBL_RELEASE_TAP_MS) {
        return {
            tier: 'dbl',
            displayDeltaMs: deltaFromUpMs,
            logTag: ' [LỖI CLICK ĐÚP]',
        };
    }

    const isWarnPress = validDown && deltaDownMs < WARN_PRESS_MS;
    const isWarnGap = validGap && deltaFromUpMs < WARN_GAP_MS;
    if (isWarnPress || isWarnGap) {
        return {
            tier: 'warn',
            displayDeltaMs: isWarnGap && !isWarnPress ? deltaFromUpMs : (validDown ? deltaDownMs : deltaFromUpMs),
            logTag: ' [NHỊP NHANH - THEO DÕI]',
        };
    }

    return {
        tier: 'ok',
        displayDeltaMs: validDown ? deltaDownMs : deltaFromUpMs,
        logTag: '',
    };
}

/** Merges a newly detected fault kind into the button's cumulative fault classification. */
export function mergeMouseFaultKind(
    existing: MouseButtonFaultKind | undefined,
    incoming: 'dbl' | 'drop'
): MouseButtonFaultKind {
    if (!existing) return incoming;
    if (existing === incoming) return existing;
    return 'both';
}

/** Formats a single-line click interval entry for the tester's live telemetry log (starts with numeric seconds so `parseFloat` extracts delta). */
export function formatMouseDeltaLog(btnLabel: string, result: MouseBounceResult, prevHoldMs = 0): string {
    const deltaSec = (result.displayDeltaMs / 1000).toFixed(4);
    if (result.tier === 'drop' && prevHoldMs > 0) {
        return `${deltaSec}s${btnLabel} (giữ ${Math.round(prevHoldMs)}ms)${result.logTag}`;
    }
    return `${deltaSec}s${btnLabel}${result.logTag}`;
}
