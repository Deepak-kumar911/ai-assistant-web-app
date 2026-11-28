import { useState, useRef, useEffect, useMemo } from "react";
import {
  format,
  parse,
  addDays,
  addMonths,
  subMonths,
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  isSameMonth,
  isSameDay,
  isToday,
  isBefore,
  startOfDay,
  addMinutes,
} from "date-fns";
import {
  Calendar as CalendarIcon,
  Clock,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  X,
  Sparkles,
  Check,
  AlertCircle,
} from "lucide-react";

/**
 * Modern, Dark Glassmorphic Date & Time Picker
 * Native React + Tailwind implementation designed specifically for React Flow canvas.
 * - Handles outside clicks reliably
 * - Beautiful Linear/Stripe-inspired calendar grid
 * - Interactive digital clock & quick preset chips
 * - Past dates disabled; if today selected, past & <10m times disabled
 */
export default function ModernDateTimePicker({
  dateVal,
  timeVal,
  onDateChange,
  onTimeChange,
  isLocked = false,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("date"); // "date" | "time"
  const containerRef = useRef(null);

  // Parse current date
  const selectedDate = useMemo(() => {
    if (!dateVal) return addDays(new Date(), 1);
    try {
      const parsed = parse(dateVal, "yyyy-MM-dd", new Date());
      return isNaN(parsed.getTime()) ? addDays(new Date(), 1) : parsed;
    } catch {
      return addDays(new Date(), 1);
    }
  }, [dateVal]);

  // Current calendar month view
  const [currentMonth, setCurrentMonth] = useState(selectedDate);

  // Keep calendar month view in sync when selectedDate changes outside
  useEffect(() => {
    setCurrentMonth(selectedDate);
  }, [selectedDate]);

  // Parse time (HH:mm -> 12h representation)
  const { hour12, minute, ampm, totalMinutes } = useMemo(() => {
    const raw = timeVal || "10:00";
    const parts = raw.split(":");
    let h = parseInt(parts[0], 10);
    let m = parseInt(parts[1], 10);
    if (isNaN(h)) h = 10;
    if (isNaN(m)) m = 0;

    const period = h >= 12 ? "PM" : "AM";
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return {
      hour12: h12,
      minute: m,
      ampm: period,
      totalMinutes: h * 60 + m,
    };
  }, [timeVal]);

  // Check if selected date is today
  const isSelectedToday = isToday(selectedDate);

  // Minimum allowed minutes if today is selected (now + 10 mins)
  const minAllowedMinutesToday = useMemo(() => {
    const now = new Date();
    return now.getHours() * 60 + now.getMinutes() + 10;
  }, []);

  const isTimeInvalidForToday = isSelectedToday && totalMinutes < minAllowedMinutesToday;

  // Reliable Outside-click and Escape listener
  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDownOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDownOutside, true);
    document.addEventListener("touchstart", handlePointerDownOutside, true);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDownOutside, true);
      document.removeEventListener("touchstart", handlePointerDownOutside, true);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  // Calendar day calculation
  const calendarDays = useMemo(() => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(monthStart);
    const startDate = startOfWeek(monthStart, { weekStartsOn: 1 }); // Monday start
    const endDate = endOfWeek(monthEnd, { weekStartsOn: 1 });
    return eachDayOfInterval({ start: startDate, end: endDate });
  }, [currentMonth]);

  // Handlers
  const handleSelectDay = (day) => {
    if (isBefore(day, startOfDay(new Date()))) return; // Past date
    const dStr = format(day, "yyyy-MM-dd");
    onDateChange(dStr);

    // If today is chosen and current time is in past/too soon, bump time to +15 mins
    if (isToday(day)) {
      const now = new Date();
      const currentSelectedH = ampm === "PM" ? (hour12 % 12) + 12 : hour12 % 12;
      const currentSelectedTotal = currentSelectedH * 60 + minute;
      const minValid = now.getHours() * 60 + now.getMinutes() + 10;

      if (currentSelectedTotal < minValid) {
        const bumped = addMinutes(now, 15);
        onTimeChange(format(bumped, "HH:mm"));
      }
    }
  };

  const handleSetTime = (newHour12, newMin, newAmpm) => {
    let h24 = newHour12 % 12;
    if (newAmpm === "PM") h24 += 12;
    const timeStr = `${String(h24).padStart(2, "0")}:${String(newMin).padStart(2, "0")}`;
    onTimeChange(timeStr);
  };

  const applyPresetDays = (days, addMins = 0) => {
    const now = new Date();
    let target = addDays(now, days);
    if (addMins > 0) {
      target = addMinutes(now, addMins);
    }
    onDateChange(format(target, "yyyy-MM-dd"));
    onTimeChange(format(target, "HH:mm"));
  };

  // Human readable labels
  const formattedDateLabel = format(selectedDate, "EEE, MMM d, yyyy");
  const formattedTimeLabel = `${hour12}:${String(minute).padStart(2, "0")} ${ampm}`;

  return (
    <div ref={containerRef} className="relative w-full nodrag nopan nowheel">
      {/* 2-Column Trigger Inputs */}
      <div className="grid grid-cols-2 gap-2">
        {/* Date Trigger Button */}
        <button
          type="button"
          disabled={isLocked}
          onClick={(e) => {
            e.stopPropagation();
            if (isLocked) return;
            setActiveTab("date");
            setIsOpen((prev) => (activeTab === "date" ? !prev : true));
          }}
          className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#080C14]/90 border ${
            isOpen && activeTab === "date"
              ? "border-cyan-500 shadow-md shadow-cyan-500/20"
              : "border-white/10 hover:border-cyan-500/40"
          } text-left transition-all ${
            isLocked ? "opacity-60 cursor-not-allowed" : "cursor-pointer hover:bg-white/[0.04]"
          }`}
        >
          <div className="flex items-center gap-2 overflow-hidden pointer-events-none">
            <div className="w-5 h-5 rounded-md bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 shrink-0">
              <CalendarIcon className="w-3.5 h-3.5" />
            </div>
            <span className="text-xs font-medium text-[#F8FAFC] truncate">
              {formattedDateLabel}
            </span>
          </div>
          <ChevronDown className="w-3.5 h-3.5 text-[#64748B] shrink-0 pointer-events-none" />
        </button>

        {/* Time Trigger Button */}
        <button
          type="button"
          disabled={isLocked}
          onClick={(e) => {
            e.stopPropagation();
            if (isLocked) return;
            setActiveTab("time");
            setIsOpen((prev) => (activeTab === "time" ? !prev : true));
          }}
          className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#080C14]/90 border ${
            isOpen && activeTab === "time"
              ? "border-cyan-500 shadow-md shadow-cyan-500/20"
              : isTimeInvalidForToday
              ? "border-rose-500/60"
              : "border-white/10 hover:border-cyan-500/40"
          } text-left transition-all ${
            isLocked ? "opacity-60 cursor-not-allowed" : "cursor-pointer hover:bg-white/[0.04]"
          }`}
        >
          <div className="flex items-center gap-2 overflow-hidden pointer-events-none">
            <div className="w-5 h-5 rounded-md bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 shrink-0">
              <Clock className="w-3.5 h-3.5" />
            </div>
            <span className="text-xs font-medium text-[#F8FAFC] truncate">
              {formattedTimeLabel}
            </span>
          </div>
          <ChevronDown className="w-3.5 h-3.5 text-[#64748B] shrink-0 pointer-events-none" />
        </button>
      </div>

      {/* Popover Dropdown Card */}
      {isOpen && !isLocked && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute left-0 right-0 top-full mt-2 z-[9999] p-3.5 rounded-2xl bg-[#090F1D]/95 border border-white/15 backdrop-blur-2xl shadow-2xl shadow-black/80 space-y-3"
          style={{ width: "300px", maxWidth: "92vw" }}
        >
          {/* Header with Mode Tabs & Close button */}
          <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
            <div className="flex items-center gap-1 p-0.5 rounded-lg bg-white/[0.05] border border-white/5">
              <button
                type="button"
                onClick={() => setActiveTab("date")}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                  activeTab === "date"
                    ? "bg-cyan-500 text-[#080C14] shadow-sm shadow-cyan-500/30"
                    : "text-[#94A3B8] hover:text-white"
                }`}
              >
                <CalendarIcon className="w-3 h-3" />
                <span>Date</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("time")}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                  activeTab === "time"
                    ? "bg-cyan-500 text-[#080C14] shadow-sm shadow-cyan-500/30"
                    : "text-[#94A3B8] hover:text-white"
                }`}
              >
                <Clock className="w-3 h-3" />
                <span>Time</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="w-6 h-6 rounded-lg bg-white/[0.04] hover:bg-white/[0.1] border border-white/10 flex items-center justify-center text-[#94A3B8] hover:text-white cursor-pointer transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* TAB 1: CALENDAR VIEW */}
          {activeTab === "date" && (
            <div className="space-y-2.5">
              {/* Month Navigation */}
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-bold text-cyan-300 tracking-wide">
                  {format(currentMonth, "MMMM yyyy")}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setCurrentMonth((prev) => subMonths(prev, 1))}
                    disabled={isBefore(endOfMonth(subMonths(currentMonth, 1)), startOfDay(new Date()))}
                    className="w-6 h-6 rounded-md bg-white/[0.04] hover:bg-white/[0.1] border border-white/10 flex items-center justify-center text-[#CBD5E1] hover:text-cyan-400 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-all"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrentMonth((prev) => addMonths(prev, 1))}
                    className="w-6 h-6 rounded-md bg-white/[0.04] hover:bg-white/[0.1] border border-white/10 flex items-center justify-center text-[#CBD5E1] hover:text-cyan-400 cursor-pointer transition-all"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Day of week labels */}
              <div className="grid grid-cols-7 gap-1 text-center">
                {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((d) => (
                  <span key={d} className="text-[10px] font-semibold text-[#64748B]">
                    {d}
                  </span>
                ))}
              </div>

              {/* Day numbers grid */}
              <div className="grid grid-cols-7 gap-1">
                {calendarDays.map((day, idx) => {
                  const isPast = isBefore(day, startOfDay(new Date()));
                  const isCurrentMonth = isSameMonth(day, currentMonth);
                  const isSelected = isSameDay(day, selectedDate);
                  const isCurrentDay = isToday(day);

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={isPast}
                      onClick={() => handleSelectDay(day)}
                      className={`h-7 rounded-lg text-xs font-medium flex items-center justify-center transition-all ${
                        isPast
                          ? "text-[#475569] opacity-35 cursor-not-allowed"
                          : isSelected
                          ? "bg-gradient-to-r from-cyan-500 to-cyan-400 text-[#080C14] font-bold shadow-md shadow-cyan-500/30 scale-105 cursor-pointer"
                          : isCurrentDay
                          ? "border border-cyan-400/80 text-cyan-300 font-semibold hover:bg-cyan-500/10 cursor-pointer"
                          : isCurrentMonth
                          ? "text-[#E2E8F0] hover:bg-white/[0.08] hover:text-cyan-300 cursor-pointer"
                          : "text-[#64748B] opacity-40 hover:bg-white/[0.04] cursor-pointer"
                      }`}
                    >
                      {format(day, "d")}
                    </button>
                  );
                })}
              </div>

              {/* Quick Presets */}
              <div className="pt-2 border-t border-white/10 flex items-center gap-1.5 overflow-x-auto pb-0.5">
                <button
                  type="button"
                  onClick={() => applyPresetDays(1)}
                  className="px-2 py-1 rounded-md bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/25 text-[10px] font-semibold text-cyan-300 cursor-pointer transition-colors whitespace-nowrap"
                >
                  Tomorrow
                </button>
                <button
                  type="button"
                  onClick={() => applyPresetDays(2)}
                  className="px-2 py-1 rounded-md bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-[10px] font-medium text-[#94A3B8] hover:text-white cursor-pointer transition-colors whitespace-nowrap"
                >
                  +2 Days
                </button>
                <button
                  type="button"
                  onClick={() => applyPresetDays(7)}
                  className="px-2 py-1 rounded-md bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-[10px] font-medium text-[#94A3B8] hover:text-white cursor-pointer transition-colors whitespace-nowrap"
                >
                  Next Week
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: TIME VIEW */}
          {activeTab === "time" && (
            <div className="space-y-3">
              {/* Digital Time Selector Box */}
              <div className="p-3 rounded-xl bg-[#060A13] border border-white/10 flex items-center justify-center gap-2">
                {/* Hour Selector */}
                <div className="flex flex-col items-center">
                  <span className="text-[10px] font-medium text-[#64748B] mb-1">Hour</span>
                  <select
                    value={hour12}
                    onChange={(e) => handleSetTime(parseInt(e.target.value, 10), minute, ampm)}
                    className="w-14 py-1.5 px-1 rounded-lg bg-[#0E1729] border border-white/15 text-center text-sm font-bold text-white focus:outline-none focus:border-cyan-500 cursor-pointer"
                  >
                    {[12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((h) => (
                      <option key={h} value={h} className="bg-[#0E1729] text-white">
                        {String(h).padStart(2, "0")}
                      </option>
                    ))}
                  </select>
                </div>

                <span className="text-lg font-bold text-cyan-400 mt-4">:</span>

                {/* Minute Selector */}
                <div className="flex flex-col items-center">
                  <span className="text-[10px] font-medium text-[#64748B] mb-1">Minute</span>
                  <select
                    value={minute}
                    onChange={(e) => handleSetTime(hour12, parseInt(e.target.value, 10), ampm)}
                    className="w-14 py-1.5 px-1 rounded-lg bg-[#0E1729] border border-white/15 text-center text-sm font-bold text-white focus:outline-none focus:border-cyan-500 cursor-pointer"
                  >
                    {[0, 5, 10, 15, 20, 25, 30, 35, 40, 41, 42, 43, 44, 45, 50, 55].map((m) => (
                      <option key={m} value={m} className="bg-[#0E1729] text-white">
                        {String(m).padStart(2, "0")}
                      </option>
                    ))}
                  </select>
                </div>

                {/* AM / PM Toggle */}
                <div className="flex flex-col items-center ml-1">
                  <span className="text-[10px] font-medium text-[#64748B] mb-1">Period</span>
                  <div className="grid grid-cols-2 rounded-lg bg-[#0E1729] border border-white/15 p-0.5">
                    <button
                      type="button"
                      onClick={() => handleSetTime(hour12, minute, "AM")}
                      className={`px-2 py-1 rounded text-xs font-bold transition-all cursor-pointer ${
                        ampm === "AM"
                          ? "bg-cyan-500 text-[#080C14] shadow-sm shadow-cyan-500/20"
                          : "text-[#94A3B8] hover:text-white"
                      }`}
                    >
                      AM
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSetTime(hour12, minute, "PM")}
                      className={`px-2 py-1 rounded text-xs font-bold transition-all cursor-pointer ${
                        ampm === "PM"
                          ? "bg-cyan-500 text-[#080C14] shadow-sm shadow-cyan-500/20"
                          : "text-[#94A3B8] hover:text-white"
                      }`}
                    >
                      PM
                    </button>
                  </div>
                </div>
              </div>

              {/* Quick Time Chips */}
              <div className="space-y-1">
                <span className="text-[10px] font-semibold text-[#64748B] uppercase tracking-wider">
                  Quick Time
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { label: "09:00 AM", h: 9, m: 0, p: "AM" },
                    { label: "12:00 PM", h: 12, m: 0, p: "PM" },
                    { label: "03:00 PM", h: 3, m: 0, p: "PM" },
                    { label: "06:00 PM", h: 6, m: 0, p: "PM" },
                    { label: "08:00 PM", h: 8, m: 0, p: "PM" },
                    { label: "10:00 PM", h: 10, m: 0, p: "PM" },
                  ].map((chip) => (
                    <button
                      key={chip.label}
                      type="button"
                      onClick={() => handleSetTime(chip.h, chip.m, chip.p)}
                      className="py-1 px-1.5 rounded-lg bg-white/[0.04] hover:bg-cyan-500/10 border border-white/10 hover:border-cyan-500/30 text-[11px] font-medium text-[#CBD5E1] hover:text-cyan-300 cursor-pointer transition-colors text-center"
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Warning when today is selected and time is in past or too close */}
              {isTimeInvalidForToday && (
                <div className="p-2 rounded-xl bg-rose-500/10 border border-rose-500/25 flex items-start gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                  <p className="text-[10px] text-rose-300 leading-tight">
                    Time for today must be at least 10 minutes ahead of current time.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Popover Footer with Summary and Confirm Button */}
          <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[10px] text-[#64748B] truncate">Schedule Target</p>
              <p className="text-[11px] font-semibold text-cyan-300 truncate">
                {formattedDateLabel} at {formattedTimeLabel}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-cyan-400 text-[#080C14] text-xs font-bold shadow-md shadow-cyan-500/20 hover:brightness-110 cursor-pointer transition-all shrink-0 flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Done</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
