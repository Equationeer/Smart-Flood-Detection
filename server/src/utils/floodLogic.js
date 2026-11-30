const DEFAULT_THRESHOLDS = {
  rainWetThreshold: 500,
  rainWetCondition: 'below', // 'below' (reading < threshold = wet) or 'above' (reading > threshold = wet)
  potWarningThreshold: 650,
  potDangerThreshold: 850,
  waterWarningThreshold: 30, // cm (smaller distance = higher water level)
  waterDangerThreshold: 15,  // cm
};

/**
 * Determines whether the HW-481 rain sensor indicates wet conditions.
 * @param {number|null|undefined} rainValue
 * @param {object} thresholds
 * @returns {boolean}
 */
function isRainWet(rainValue, thresholds = DEFAULT_THRESHOLDS) {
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
 * Computes flood status (DANGER > WARNING > NORMAL) and buzzer state.
 * Buzzer activates ONLY in DANGER.
 * @param {object} reading - { waterDistance, rainValue, simulatedInput }
 * @param {object} thresholds
 * @returns {{ floodStatus: 'NORMAL'|'WARNING'|'DANGER', buzzerActive: boolean, reasons: string[] }}
 */
function calculateFloodStatus(reading, thresholds = DEFAULT_THRESHOLDS) {
  const { waterDistance, rainValue, simulatedInput } = reading || {};
  const reasons = [];

  const hasWater = waterDistance !== null && waterDistance !== undefined && !Number.isNaN(Number(waterDistance));
  const hasPot = simulatedInput !== null && simulatedInput !== undefined && !Number.isNaN(Number(simulatedInput));

  const water = hasWater ? Number(waterDistance) : null;
  const pot = hasPot ? Number(simulatedInput) : null;
  const rainWet = isRainWet(rainValue, thresholds);

  // 1. DANGER has highest priority
  if (water !== null && water <= thresholds.waterDangerThreshold) {
    reasons.push(`Water distance (${water} cm) <= danger threshold (${thresholds.waterDangerThreshold} cm)`);
  }
  if (pot !== null && pot >= thresholds.potDangerThreshold) {
    reasons.push(`Simulated flow input (${pot}) >= danger threshold (${thresholds.potDangerThreshold})`);
  }

  if (reasons.length > 0) {
    return {
      floodStatus: 'DANGER',
      buzzerActive: true,
      reasons,
    };
  }

  // 2. WARNING
  if (water !== null && water <= thresholds.waterWarningThreshold) {
    reasons.push(`Water distance (${water} cm) <= warning threshold (${thresholds.waterWarningThreshold} cm)`);
  }
  if (pot !== null && pot >= thresholds.potWarningThreshold) {
    reasons.push(`Simulated flow input (${pot}) >= warning threshold (${thresholds.potWarningThreshold})`);
  }
  if (rainWet) {
    const dir = thresholds.rainWetCondition === 'above' ? '>' : '<';
    reasons.push(`Rain sensor (${rainValue}) indicates wet (${dir} ${thresholds.rainWetThreshold})`);
  }

  if (reasons.length > 0) {
    return {
      floodStatus: 'WARNING',
      buzzerActive: false,
      reasons,
    };
  }

  // 3. NORMAL
  return {
    floodStatus: 'NORMAL',
    buzzerActive: false,
    reasons: ['All monitored parameters within normal prototype thresholds'],
  };
}

/**
 * Validates threshold settings payload.
 * @param {object} input
 * @returns {{ valid: boolean, errors: string[], sanitized?: object }}
 */
function validateThresholds(input) {
  const errors = [];
  if (!input || typeof input !== 'object') {
    return { valid: false, errors: ['Settings payload must be an object.'] };
  }

  const rainWetThreshold = Number(input.rainWetThreshold);
  const potWarningThreshold = Number(input.potWarningThreshold);
  const potDangerThreshold = Number(input.potDangerThreshold);
  const waterWarningThreshold = Number(input.waterWarningThreshold);
  const waterDangerThreshold = Number(input.waterDangerThreshold);
  const rainWetCondition = input.rainWetCondition === 'above' ? 'above' : 'below';

  if (!Number.isFinite(rainWetThreshold) || rainWetThreshold < 0 || rainWetThreshold > 1023) {
    errors.push('Rain wet threshold must be between 0 and 1023.');
  }
  if (!Number.isFinite(potWarningThreshold) || potWarningThreshold < 0 || potWarningThreshold > 1023) {
    errors.push('Potentiometer warning threshold must be between 0 and 1023.');
  }
  if (!Number.isFinite(potDangerThreshold) || potDangerThreshold < 0 || potDangerThreshold > 1023) {
    errors.push('Potentiometer danger threshold must be between 0 and 1023.');
  }
  if (Number.isFinite(potWarningThreshold) && Number.isFinite(potDangerThreshold) && potWarningThreshold >= potDangerThreshold) {
    errors.push('Potentiometer warning threshold must be strictly less than danger threshold.');
  }
  if (!Number.isFinite(waterWarningThreshold) || waterWarningThreshold <= 0 || waterWarningThreshold > 400) {
    errors.push('Water distance warning threshold must be between 1 and 400 cm.');
  }
  if (!Number.isFinite(waterDangerThreshold) || waterDangerThreshold <= 0 || waterDangerThreshold > 400) {
    errors.push('Water distance danger threshold must be between 1 and 400 cm.');
  }
  if (Number.isFinite(waterDangerThreshold) && Number.isFinite(waterWarningThreshold) && waterDangerThreshold >= waterWarningThreshold) {
    errors.push('Water distance danger threshold must be strictly less than warning threshold (smaller distance = higher water).');
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: [],
    sanitized: {
      rainWetThreshold,
      rainWetCondition,
      potWarningThreshold,
      potDangerThreshold,
      waterWarningThreshold,
      waterDangerThreshold,
    },
  };
}

module.exports = {
  DEFAULT_THRESHOLDS,
  isRainWet,
  calculateFloodStatus,
  validateThresholds,
};
