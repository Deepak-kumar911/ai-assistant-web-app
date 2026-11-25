import { useRef } from "react";
import { Send, FileText, AlignLeft, AtSign, Tag } from "lucide-react";
import { useNodeForm } from "../../hooks/useNodeForm";
import NodeBase from "../NodeBase";

export default function DmNode({ id, data, selected }) {
  const { updateField } = useNodeForm(id);
  const dmType = data.dmType || "text";
  const textareaRef = useRef(null);

  const insertVariable = (variableToken) => {
    const textarea = textareaRef.current;
    const current = data.text || "";
    if (!textarea) {
      updateField("text", current + (current ? " " : "") + variableToken);
      return;
    }
    const start = textarea.selectionStart ?? current.length;
    const end = textarea.selectionEnd ?? current.length;
    const next = current.substring(0, start) + variableToken + current.substring(end);
    updateField("text", next);

    setTimeout(() => {
      textarea.focus();
      const newPos = start + variableToken.length;
      textarea.setSelectionRange(newPos, newPos);
    }, 0);
  };

  return (
    <NodeBase
      id={id}
      title="Direct Message"
      badge="ACTION"
      icon={<Send className="w-4 h-4 text-violet-400" />}
      data={data}
      selected={selected}
      disableDelete={false}
      handles={[
        { id: "in", type: "target", offset: 50 },
      ]}
    >
      <div className="space-y-3">
        <div>
          <label className="node-label">Message Format</label>
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#080C14]/90 border border-white/10">
            <button
              type="button"
              onClick={() => updateField("dmType", "text")}
              className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                dmType === "text"
                  ? "bg-gradient-to-r from-violet-500 to-purple-400 text-white shadow-md shadow-violet-500/20"
                  : "text-[#94A3B8] hover:text-white hover:bg-white/[0.04]"
              }`}
            >
              <AlignLeft className="w-3.5 h-3.5" />
              <span>Custom Text</span>
            </button>
            <button
              type="button"
              onClick={() => updateField("dmType", "template")}
              className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                dmType === "template"
                  ? "bg-gradient-to-r from-violet-500 to-purple-400 text-white shadow-md shadow-violet-500/20"
                  : "text-[#94A3B8] hover:text-white hover:bg-white/[0.04]"
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Template</span>
            </button>
          </div>
        </div>

        {dmType === "text" ? (
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="node-label mb-0">Direct Message Content</label>
            </div>
            <textarea
              ref={textareaRef}
              rows={3}
              value={data.text || ""}
              onChange={(e) => updateField("text", e.target.value)}
              placeholder="Hi {{username}}! Thanks for your comment. Here is the special link: https://..."
            />
            {/* Dynamic Variable Chips */}
            <div className="mt-2 pt-2 border-t border-white/5 space-y-1.5">
              <div className="flex items-center gap-1 text-[11px] text-gray-400">
                <AtSign className="w-3 h-3 text-violet-400" />
                <span>Insert dynamic variable:</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { label: "Username", token: "{{username}}" },
                  { label: "Full Name", token: "{{full_name}}" },
                  { label: "Matched Keyword", token: "{{keyword}}" },
                ].map((item) => (
                  <button
                    key={item.token}
                    type="button"
                    onClick={() => insertVariable(item.token)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-violet-500/15 text-violet-300 border border-violet-500/30 hover:bg-violet-500/25 hover:text-white transition-colors cursor-pointer"
                  >
                    <span>{item.label}</span>
                    <span className="text-[10px] opacity-75 font-mono">{item.token}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div>
            <label className="node-label">Pre-configured Template</label>
            <input
              value={data.templateName || ""}
              onChange={(e) => updateField("templateName", e.target.value)}
              placeholder="e.g. welcome_lead_discount"
            />
          </div>
        )}
      </div>
    </NodeBase>
  );
}
