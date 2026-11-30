import { useEffect } from "react";
import { format, addDays } from "date-fns";
import { Zap, Calendar, Clock, Lock } from "lucide-react";
import { useNodeForm } from "../../hooks/useNodeForm";
import NodeBase from "../NodeBase";
import ModernDateTimePicker from "./ModernDateTimePicker";

export default function ScheduleNode({ id, data, selected }) {
  const { updateField } = useNodeForm(id);
  // Default to "future" so the date & time picker is immediately showing
  const scheduleType = data.scheduleType || "future";
  const isLocked =
    Boolean(data.isWorkflowLocked) ||
    data.workflowStatus === "running" ||
    data.workflowStatus === "completed" ||
    data.workflowStatus === "scheduled" ||
    data.workflowStatus === "paused";

  // Helper to get tomorrow's date string (YYYY-MM-DD)
  const getTomorrowDateStr = () => {
    return format(addDays(new Date(), 1), "yyyy-MM-dd");
  };

  // Helper to get current time string (HH:mm)
  const getCurrentTimeStr = () => {
    return format(new Date(), "HH:mm");
  };

  // Compute local Date(y, m-1, d, hh, mm) and save scheduleTime (ISO), timezoneOffsetMinutes, scheduledDate, scheduledTime
  const saveScheduleDateTime = (dateStr, timeStr) => {
    if (!dateStr || !timeStr) return;
    const [y, m, d] = dateStr.split("-").map(Number);
    const [hh, mm] = timeStr.split(":").map(Number);
    if (!y || !m || !d || Number.isNaN(hh) || Number.isNaN(mm)) return;

    const localDate = new Date(y, m - 1, d, hh, mm, 0, 0);
    updateField("scheduledDate", dateStr);
    updateField("date", dateStr);
    updateField("scheduledTime", timeStr);
    updateField("time", timeStr);
    updateField("scheduleTime", localDate.toISOString());
    updateField("timezoneOffsetMinutes", new Date().getTimezoneOffset());
  };

  // Ensure default scheduleType ("future"), tomorrow's date, current time, and timezone fields are initialized on mount
  useEffect(() => {
    if (isLocked) return;
    const tomorrowStr = getTomorrowDateStr();
    const curTimeStr = getCurrentTimeStr();

    const effectiveType = data.scheduleType || "future";
    if (!data.scheduleType) {
      updateField("scheduleType", "future");
    }

    if (effectiveType === "future") {
      const resolvedDate = data.scheduledDate || data.date || tomorrowStr;
      const resolvedTime = data.scheduledTime || data.time || curTimeStr;
      saveScheduleDateTime(resolvedDate, resolvedTime);
    }
  }, []);

  // When switching between instant and future
  const handleTypeChange = (type) => {
    if (isLocked) return;
    updateField("scheduleType", type);

    if (type === "future") {
      const defaultDate = data.scheduledDate || data.date || getTomorrowDateStr();
      const defaultTime = data.scheduledTime || data.time || getCurrentTimeStr();
      saveScheduleDateTime(defaultDate, defaultTime);
    }
  };

  const handleDateChange = (newDateStr) => {
    if (isLocked) return;
    const activeTime = data.scheduledTime || data.time || getCurrentTimeStr();
    saveScheduleDateTime(newDateStr, activeTime);
  };

  const handleTimeChange = (newTimeStr) => {
    if (isLocked) return;
    const activeDate = data.scheduledDate || data.date || getTomorrowDateStr();
    saveScheduleDateTime(activeDate, newTimeStr);
  };

  // Quick preset shortcuts
  const applyPreset = (presetDays, extraMinutes = 0) => {
    if (isLocked) return;
    const now = new Date();
    let target = addDays(now, presetDays);
    if (extraMinutes > 0) {
      target = new Date(now.getTime() + extraMinutes * 60000);
    }
    const dStr = format(target, "yyyy-MM-dd");
    const tStr = format(target, "HH:mm");

    saveScheduleDateTime(dStr, tStr);
  };

  const currentDateVal = data.scheduledDate || data.date || getTomorrowDateStr();
  const currentTimeVal = data.scheduledTime || data.time || getCurrentTimeStr();

  return (
    <NodeBase
      id={id}
      title="Trigger: Schedule"
      badge="TRIGGER"
      icon={<Clock className="w-4 h-4 text-cyan-400" />}
      data={data}
      selected={selected}
      accentColor="cyan"
      handles={[{ id: "schedule", type: "source", offset: 50 }]}
    >
      <div className="space-y-3">
        {/* Lock indicator banner when stage is running, completed or scheduled */}
        {isLocked && (
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-300">
            <Lock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>Schedule locked ({data.workflowStatus || "active"})</span>
          </div>
        )}

        {/* Instant vs Scheduled Segmented Buttons */}
        <div>
          <label className="node-label">Execution Mode</label>
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#080C14]/90 border border-white/10">
            <button
              type="button"
              disabled={isLocked}
              onClick={() => handleTypeChange("instant")}
              className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-semibold transition-all ${
                isLocked ? "cursor-not-allowed opacity-60" : "cursor-pointer"
              } ${
                scheduleType === "instant"
                  ? "bg-gradient-to-r from-cyan-500 to-cyan-400 text-[#080C14] shadow-md shadow-cyan-500/20"
                  : "text-[#94A3B8] hover:text-white hover:bg-white/[0.04]"
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Instant</span>
            </button>
            <button
              type="button"
              disabled={isLocked}
              onClick={() => handleTypeChange("future")}
              className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-semibold transition-all ${
                isLocked ? "cursor-not-allowed opacity-60" : "cursor-pointer"
              } ${
                scheduleType === "future"
                  ? "bg-gradient-to-r from-cyan-500 to-cyan-400 text-[#080C14] shadow-md shadow-cyan-500/20"
                  : "text-[#94A3B8] hover:text-white hover:bg-white/[0.04]"
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Scheduled</span>
            </button>
          </div>
        </div>

        {scheduleType === "instant" ? (
          <div className="p-3 rounded-xl bg-cyan-500/[0.07] border border-cyan-500/20 flex items-start gap-2.5">
            <div className="w-5 h-5 rounded-md bg-cyan-500/20 flex items-center justify-center text-cyan-400 shrink-0 mt-0.5">
              <Zap className="w-3 h-3" />
            </div>
            <div>
              <p className="text-xs font-semibold text-cyan-300">Publish Immediately</p>
              <p className="text-[11px] text-[#94A3B8] leading-tight mt-0.5">
                Executes right after workflow activation with zero delay.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-2 pt-1">
            {/* Quick Presets Bar */}
            {!isLocked && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                <button
                  type="button"
                  onClick={() => applyPreset(1)}
                  className="px-2 py-0.5 rounded-md bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/20 text-[10px] font-semibold text-cyan-300 whitespace-nowrap cursor-pointer transition-colors"
                >
                  Tomorrow
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset(2)}
                  className="px-2 py-0.5 rounded-md bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-[10px] font-medium text-[#94A3B8] hover:text-white whitespace-nowrap cursor-pointer transition-colors"
                >
                  In 2 Days
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset(7)}
                  className="px-2 py-0.5 rounded-md bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-[10px] font-medium text-[#94A3B8] hover:text-white whitespace-nowrap cursor-pointer transition-colors"
                >
                  Next Week
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset(0, 60)}
                  className="px-2 py-0.5 rounded-md bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-[10px] font-medium text-[#94A3B8] hover:text-white whitespace-nowrap cursor-pointer transition-colors"
                >
                  +1 Hour
                </button>
              </div>
            )}

            {/* Labels and Modern Date & Time Picker */}
            <div className="space-y-1">
              <div className="grid grid-cols-2 gap-2">
                <label className="node-label">Date</label>
                <label className="node-label">Time</label>
              </div>

              {/* Ultra-Modern Native Glassmorphic Date Time Picker */}
              <ModernDateTimePicker
                dateVal={currentDateVal}
                timeVal={currentTimeVal}
                onDateChange={handleDateChange}
                onTimeChange={handleTimeChange}
                isLocked={isLocked}
              />
            </div>
          </div>
        )}
      </div>
    </NodeBase>
  );
}
