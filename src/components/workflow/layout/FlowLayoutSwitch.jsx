import { useState, useRef, useEffect } from "react";
import {
  ArrowRight,
  ArrowDown,
  Sparkles,
  ZoomIn,
  ZoomOut,
  Maximize2,
  MoreVertical,
  Check,
} from "lucide-react";
import { useReactFlow } from "reactflow";
import "../../../styles/flowLayout.css";

export default function FlowLayoutSwitch({
  direction = "LR",
  onChange,
  onAutoLayout,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const { zoomIn, zoomOut, fitView } = useReactFlow();

  // Close menu on click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="layout-switch flex items-center gap-1 p-1 rounded-xl bg-[#0F172A]/90 backdrop-blur-xl border border-white/10 shadow-xl select-none">
      {/* Zoom In */}
      <button
        type="button"
        onClick={() => zoomIn && zoomIn({ duration: 300 })}
        className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
        title="Zoom In"
      >
        <ZoomIn className="w-3.5 h-3.5" />
      </button>

      {/* Zoom Out */}
      <button
        type="button"
        onClick={() => zoomOut && zoomOut({ duration: 300 })}
        className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
        title="Zoom Out"
      >
        <ZoomOut className="w-3.5 h-3.5" />
      </button>

      {/* Fit View */}
      <button
        type="button"
        onClick={() => fitView && fitView({ padding: 0.2, duration: 400 })}
        className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
        title="Fit to Screen"
      >
        <Maximize2 className="w-3.5 h-3.5" />
      </button>

      {/* Divider */}
      <div className="w-px h-4 bg-white/10 mx-0.5" />

      {/* 3-Dot Layout Management Dropdown */}
      <div className="relative" ref={menuRef}>
        <button
          type="button"
          onClick={() => setMenuOpen(!menuOpen)}
          className={`p-1.5 rounded-lg transition-colors flex items-center justify-center cursor-pointer ${
            menuOpen
              ? "bg-cyan-500/20 text-cyan-300"
              : "text-gray-400 hover:text-white hover:bg-white/10"
          }`}
          title="Manage Layout: Line (LR), Vertical (TB), Auto Align"
        >
          <MoreVertical className="w-4 h-4" />
        </button>

        {menuOpen && (
          <div className="absolute top-full left-0 mt-2 w-48 py-1.5 rounded-xl bg-[#0F172A]/95 backdrop-blur-2xl border border-white/15 shadow-2xl z-50 animate-in fade-in zoom-in-95 duration-150">
            <div className="px-3 py-1 text-[10px] font-bold text-gray-400 uppercase tracking-wider">
              Layout Direction
            </div>

            {/* Line (LR) */}
            <button
              type="button"
              onClick={() => {
                onChange("LR");
                setMenuOpen(false);
              }}
              className={`w-full flex items-center justify-between px-3 py-2 text-xs transition-colors text-left cursor-pointer ${
                direction === "LR"
                  ? "bg-cyan-500/15 text-cyan-300 font-semibold"
                  : "text-gray-300 hover:bg-white/5 hover:text-white"
              }`}
            >
              <div className="flex items-center gap-2">
                <ArrowRight className="w-3.5 h-3.5" />
                <span>Line (LR)</span>
              </div>
              {direction === "LR" && <Check className="w-3.5 h-3.5 text-cyan-400" />}
            </button>

            {/* Vertical (TB) */}
            <button
              type="button"
              onClick={() => {
                onChange("TB");
                setMenuOpen(false);
              }}
              className={`w-full flex items-center justify-between px-3 py-2 text-xs transition-colors text-left cursor-pointer ${
                direction === "TB"
                  ? "bg-cyan-500/15 text-cyan-300 font-semibold"
                  : "text-gray-300 hover:bg-white/5 hover:text-white"
              }`}
            >
              <div className="flex items-center gap-2">
                <ArrowDown className="w-3.5 h-3.5" />
                <span>Vertical (TB)</span>
              </div>
              {direction === "TB" && <Check className="w-3.5 h-3.5 text-cyan-400" />}
            </button>

            <div className="my-1 border-t border-white/10" />

            {/* Auto Align */}
            {onAutoLayout && (
              <button
                type="button"
                onClick={() => {
                  onAutoLayout();
                  setMenuOpen(false);
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs text-cyan-400 hover:bg-cyan-500/10 hover:text-cyan-300 font-medium transition-colors text-left cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                <span>Auto Align</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
