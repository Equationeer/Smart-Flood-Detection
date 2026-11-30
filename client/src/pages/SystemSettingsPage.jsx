import React, { useState, useEffect } from 'react';
import { Save, RotateCcw, AlertTriangle, CheckCircle2, Sliders } from 'lucide-react';
import { useDashboard } from '../context/DashboardContext';
import ConfirmDialog from '../components/common/ConfirmDialog';
import { DEFAULT_THRESHOLDS } from '../utils/floodLogic';

export default function SystemSettingsPage() {
  const { settings, handleSaveSettings, handleResetSettings, cloudStatus } = useDashboard();

  const [form, setForm] = useState(settings);
  const [errors, setErrors] = useState([]);
  const [confirmAction, setConfirmAction] = useState(null); // 'save' | 'reset' | null
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const validateForm = (values) => {
    const errs = [];
    const rain = Number(values.rainWetThreshold);
    const potWarn = Number(values.potWarningThreshold);
    const potDanger = Number(values.potDangerThreshold);
    const waterWarn = Number(values.waterWarningThreshold);
    const waterDanger = Number(values.waterDangerThreshold);

    if (!Number.isFinite(rain) || rain < 0 || rain > 1023) {
      errs.push('Rain wet threshold must be between 0 and 1023.');
    }
    if (!Number.isFinite(potWarn) || potWarn < 0 || potWarn > 1023) {
      errs.push('Potentiometer warning threshold must be between 0 and 1023.');
    }
    if (!Number.isFinite(potDanger) || potDanger < 0 || potDanger > 1023) {
      errs.push('Potentiometer danger threshold must be between 0 and 1023.');
    }
    if (potWarn >= potDanger) {
      errs.push('Potentiometer warning threshold must be strictly less than danger threshold.');
    }
    if (!Number.isFinite(waterWarn) || waterWarn <= 0 || waterWarn > 400) {
      errs.push('Water distance warning threshold must be between 1 and 400 cm.');
    }
    if (!Number.isFinite(waterDanger) || waterDanger <= 0 || waterDanger > 400) {
      errs.push('Water distance danger threshold must be between 1 and 400 cm.');
    }
    if (waterDanger >= waterWarn) {
      errs.push('Water distance danger threshold must be strictly less than warning threshold (smaller distance = higher water).');
    }
    return errs;
  };

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors([]);
  };

  const requestSave = (e) => {
    e.preventDefault();
    const validationErrors = validateForm(form);
    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      return;
    }
    setConfirmAction('save');
  };

  const executeConfirmedAction = async () => {
    setSaving(true);
    try {
      if (confirmAction === 'save') {
        await handleSaveSettings({
          ...form,
          rainWetThreshold: Number(form.rainWetThreshold),
          potWarningThreshold: Number(form.potWarningThreshold),
          potDangerThreshold: Number(form.potDangerThreshold),
          waterWarningThreshold: Number(form.waterWarningThreshold),
          waterDangerThreshold: Number(form.waterDangerThreshold),
        });
      } else if (confirmAction === 'reset') {
        await handleResetSettings();
      }
      setErrors([]);
    } catch (err) {
      setErrors([err.message]);
    } finally {
      setSaving(false);
      setConfirmAction(null);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">System Settings</h2>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          Configure prototype flood detection thresholds and sensor polarity
        </p>
      </div>

      {/* Prototype Calibration Disclaimer */}
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 flex items-start gap-3 text-xs text-amber-800 dark:text-amber-200">
        <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
        <div>
          <strong className="block mb-0.5">Prototype Demonstration Thresholds Only</strong>
          These values are example starting thresholds for prototype demonstration and testing.
          They are <strong>NOT calibrated flood safety thresholds</strong> and must be physically
          calibrated for your enclosure, river/drain depth, and sensor behavior before any real-world use.
        </div>
      </div>

      {/* Validation Errors */}
      {errors.length > 0 && (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-xs text-red-600 dark:text-red-300 space-y-1">
          <div className="font-semibold">Please fix the following validation errors:</div>
          <ul className="list-disc list-inside space-y-0.5">
            {errors.map((err, idx) => (
              <li key={idx}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Threshold Configuration Form */}
      <form
        onSubmit={requestSave}
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-6 space-y-6"
      >
        {/* HC-SR04 Water Distance */}
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
            <Sliders className="w-4 h-4 text-cyan-500" />
            HC-SR04 Ultrasonic Water Distance (cm)
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Mounted above water: smaller distance = higher water level. Danger must be less than Warning.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Water Distance Warning Threshold (cm)
              </label>
              <input
                type="number"
                value={form.waterWarningThreshold}
                onChange={(e) => handleChange('waterWarningThreshold', e.target.value)}
                className="w-full px-3 py-2 rounded-lg text-sm font-mono border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
              />
              <span className="text-[11px] text-slate-400">
                Default: {DEFAULT_THRESHOLDS.waterWarningThreshold} cm
              </span>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Water Distance Danger Threshold (cm)
              </label>
              <input
                type="number"
                value={form.waterDangerThreshold}
                onChange={(e) => handleChange('waterDangerThreshold', e.target.value)}
                className="w-full px-3 py-2 rounded-lg text-sm font-mono border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
              />
              <span className="text-[11px] text-slate-400">
                Default: {DEFAULT_THRESHOLDS.waterDangerThreshold} cm
              </span>
            </div>
          </div>
        </div>

        <hr className="border-slate-200 dark:border-slate-800" />

        {/* Potentiometer (Simulated Flow) */}
        <div className="space-y-3">
          <div className="text-sm font-semibold text-slate-900 dark:text-white">
            Potentiometer — Simulated Flow-Related Input (0–1023)
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Simulated analog input (not an actual flow sensor). Warning must be less than Danger.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Potentiometer Warning Threshold
              </label>
              <input
                type="number"
                value={form.potWarningThreshold}
                onChange={(e) => handleChange('potWarningThreshold', e.target.value)}
                className="w-full px-3 py-2 rounded-lg text-sm font-mono border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
              />
              <span className="text-[11px] text-slate-400">
                Default: {DEFAULT_THRESHOLDS.potWarningThreshold}
              </span>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Potentiometer Danger Threshold
              </label>
              <input
                type="number"
                value={form.potDangerThreshold}
                onChange={(e) => handleChange('potDangerThreshold', e.target.value)}
                className="w-full px-3 py-2 rounded-lg text-sm font-mono border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
              />
              <span className="text-[11px] text-slate-400">
                Default: {DEFAULT_THRESHOLDS.potDangerThreshold}
              </span>
            </div>
          </div>
        </div>

        <hr className="border-slate-200 dark:border-slate-800" />

        {/* HW-481 Rain Sensor */}
        <div className="space-y-3">
          <div className="text-sm font-semibold text-slate-900 dark:text-white">
            HW-481 Rain Sensor (0–1023)
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Configurable polarity because actual HW-481 output direction has not yet been calibrated.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Rain Wet Threshold
              </label>
              <input
                type="number"
                value={form.rainWetThreshold}
                onChange={(e) => handleChange('rainWetThreshold', e.target.value)}
                className="w-full px-3 py-2 rounded-lg text-sm font-mono border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
              />
              <span className="text-[11px] text-slate-400">
                Default: {DEFAULT_THRESHOLDS.rainWetThreshold}
              </span>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Wet Condition Polarity
              </label>
              <select
                value={form.rainWetCondition}
                onChange={(e) => handleChange('rainWetCondition', e.target.value)}
                className="w-full px-3 py-2 rounded-lg text-sm border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
              >
                <option value="below">Reading BELOW threshold = Wet (default)</option>
                <option value="above">Reading ABOVE threshold = Wet</option>
              </select>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setConfirmAction('reset')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            Reset to Defaults
          </button>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold transition-colors disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            Save Configuration
          </button>
        </div>
      </form>

      {/* Cloud Integration Info Card */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5 flex items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Cloud Platform Integration ({cloudStatus.provider})
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            API keys and Channel IDs are configured securely via server <code className="font-mono">.env</code> variables (never hardcoded).
          </p>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
            cloudStatus.configured
              ? 'bg-emerald-500/15 text-emerald-500'
              : 'bg-slate-500/15 text-slate-400'
          }`}
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          {cloudStatus.configured ? 'Configured' : 'Not Configured'}
        </span>
      </div>

      {/* Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={confirmAction === 'reset' ? 'Reset Prototype Thresholds?' : 'Save Threshold Configuration?'}
        message={
          confirmAction === 'reset'
            ? 'This will restore all water distance, rain sensor, and potentiometer thresholds back to the initial prototype defaults.'
            : 'Saving these thresholds will immediately update how flood status (NORMAL / WARNING / DANGER) is evaluated in the dashboard.'
        }
        confirmLabel={confirmAction === 'reset' ? 'Reset Defaults' : 'Save Changes'}
        variant={confirmAction === 'reset' ? 'danger' : 'primary'}
        onConfirm={executeConfirmedAction}
        onCancel={() => setConfirmAction(null)}
      />
    </div>
  );
}
