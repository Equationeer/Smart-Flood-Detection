export const DEFAULT_THRESHOLDS = {
  rainWetThreshold: 500,
  rainWetCondition: 'below',
  potWarningThreshold: 650,
  potDangerThreshold: 850,
  waterWarningThreshold: 30,
  waterDangerThreshold: 15,
};

export function isRainWet(rainValue, thresholds = DEFAULT_THRESHOLDS) {
  if (rainValue === null || rainValue === undefined || Number.isNaN(Number(rainValue))) {
    return false;
  }
  const val = Number(rainValue);
  if (thresholds.rainWetCondition === 'above') {
    return val > thresholds.rainWetThreshold;
  }
  return val < thresholds.rainWetThreshold;
}

/**
 * Reusable flood-status calculation function.
 * Priority: DANGER > WARNING > NORMAL.
 * Buzzer activates ONLY in DANGER.
 */
export function calculateFloodStatus(reading, thresholds = DEFAULT_THRESHOLDS) {
  const { waterDistance, rainValue, simulatedInput } = reading || {};
  const reasons = [];

  const hasWater = waterDistance !== null && waterDistance !== undefined && !Number.isNaN(Number(waterDistance));
  const hasPot = simulatedInput !== null && simulatedInput !== undefined && !Number.isNaN(Number(simulatedInput));

  const water = hasWater ? Number(waterDistance) : null;
  const pot = hasPot ? Number(simulatedInput) : null;
  const rainWet = isRainWet(rainValue, thresholds);

  if (water !== null && water <= thresholds.waterDangerThreshold) {
    reasons.push(`Water distance (${water} cm) <= ${thresholds.waterDangerThreshold} cm danger threshold`);
  }
  if (pot !== null && pot >= thresholds.potDangerThreshold) {
    reasons.push(`Simulated flow input (${pot}) >= ${thresholds.potDangerThreshold} danger threshold`);
  }

  if (reasons.length > 0) {
    return { floodStatus: 'DANGER', buzzerActive: true, reasons };
  }

  if (water !== null && water <= thresholds.waterWarningThreshold) {
    reasons.push(`Water distance (${water} cm) <= ${thresholds.waterWarningThreshold} cm warning threshold`);
  }
  if (pot !== null && pot >= thresholds.potWarningThreshold) {
    reasons.push(`Simulated flow input (${pot}) >= ${thresholds.potWarningThreshold} warning threshold`);
  }
  if (rainWet) {
    const dir = thresholds.rainWetCondition === 'above' ? '>' : '<';
    reasons.push(`Rain sensor (${rainValue}) indicates wet (${dir} ${thresholds.rainWetThreshold})`);
  }

  if (reasons.length > 0) {
    return { floodStatus: 'WARNING', buzzerActive: false, reasons };
  }

  return {
    floodStatus: 'NORMAL',
    buzzerActive: false,
    reasons: ['All monitored parameters within normal prototype thresholds'],
  };
}

export function formatTimestamp(isoString) {
  if (!isoString) return 'Unavailable';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'Invalid time';
  return date.toLocaleString([], {
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function formatShortTime(isoString) {
  if (!isoString) return '--:--';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '--:--';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function isDataStale(isoString, maxAgeSeconds = 60) {
  if (!isoString) return true;
  const ts = new Date(isoString).getTime();
  if (Number.isNaN(ts)) return true;
  return Date.now() - ts > maxAgeSeconds * 1000;
}
