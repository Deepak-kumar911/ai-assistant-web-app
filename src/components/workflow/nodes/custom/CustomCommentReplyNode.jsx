import { useState } from "react";
import { MessageSquare, Sparkles, KeyRound, X, Plus } from "lucide-react";
import { useNodeForm } from "../../hooks/useNodeForm";
import NodeBase from "../NodeBase";

export default function CommentReplyNode({ id, data, selected }) {
  const { updateField } = useNodeForm(id);
  const mode = data.mode || "keyword";
  const [keywordInput, setKeywordInput] = useState("");

  const rawKeywords = Array.isArray(data.keywords)
    ? data.keywords
    : typeof data.keyword === "string" && data.keyword.trim()
    ? data.keyword.split(",").map((k) => k.trim()).filter(Boolean)
    : [];

  const handleAddKeyword = (val) => {
    const trimmed = (val !== undefined ? val : keywordInput).trim();
    if (!trimmed) return;
    const clean = trimmed.replace(/^,+|,+$/g, "").trim();
    if (clean && !rawKeywords.includes(clean)) {
      const next = [...rawKeywords, clean];
      updateField("keywords", next);
      updateField("keyword", next.join(", "));
    }
    setKeywordInput("");
  };

  const handleRemoveKeyword = (index) => {
    const next = rawKeywords.filter((_, i) => i !== index);
    updateField("keywords", next);
    updateField("keyword", next.join(", "));
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      handleAddKeyword();
    }
  };

  return (
    <NodeBase
      id={id}
      title="Comment Automation"
      badge="ACTION"
      icon={<MessageSquare className="w-4 h-4 text-amber-400" />}
      data={data}
      selected={selected}
      disableDelete={false}
      handles={[
        { id: "keyword", type: "target", offset: 50 },
        { id: "reply", type: "source", offset: 50 },
      ]}
    >
      <div className="space-y-3">
        <div>
          <label className="node-label">Reply Mode</label>
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#080C14]/90 border border-white/10">
            <button
              type="button"
              onClick={() => updateField("mode", "keyword")}
              className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                mode === "keyword"
                  ? "bg-gradient-to-r from-amber-500 to-amber-400 text-[#080C14] shadow-md shadow-amber-500/20"
                  : "text-[#94A3B8] hover:text-white hover:bg-white/[0.04]"
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>Keyword</span>
            </button>
            <button
              type="button"
              onClick={() => updateField("mode", "ai")}
              className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                mode === "ai"
                  ? "bg-gradient-to-r from-amber-500 to-amber-400 text-[#080C14] shadow-md shadow-amber-500/20"
                  : "text-[#94A3B8] hover:text-white hover:bg-white/[0.04]"
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI Reply</span>
            </button>
          </div>
        </div>

        {mode === "keyword" ? (
          <>
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="node-label mb-0">Trigger Keywords</label>
                <span className="text-[10px] text-gray-400">Press Enter or comma</span>
              </div>
              <div className="p-2 rounded-xl bg-[#080C14]/90 border border-white/10 space-y-2 focus-within:border-amber-400/50 transition-colors">
                {rawKeywords.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {rawKeywords.map((kw, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-amber-500/15 text-amber-300 border border-amber-500/30"
                      >
                        <span>{kw}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveKeyword(idx)}
                          className="hover:text-amber-100 hover:bg-amber-500/30 rounded p-0.5 transition-colors cursor-pointer"
                        >
                          <X className="w-2.5 h-2.5" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
                <div className="flex items-center gap-1.5">
                  <input
                    value={keywordInput}
                    onChange={(e) => setKeywordInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    onBlur={() => handleAddKeyword()}
                    placeholder={rawKeywords.length === 0 ? "e.g. price, link, demo..." : "Add more..."}
                    className="flex-1 bg-transparent text-xs text-white placeholder-gray-500 outline-none p-0 border-0 focus:ring-0"
                  />
                  {keywordInput.trim() && (
                    <button
                      type="button"
                      onClick={() => handleAddKeyword()}
                      className="p-1 rounded bg-amber-500/20 text-amber-300 hover:bg-amber-500/30 transition-colors cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div>
              <label className="node-label">Public Reply</label>
              <textarea
                rows={2}
                value={data.reply || ""}
                onChange={(e) => updateField("reply", e.target.value)}
                placeholder="Sent you a DM with details! Check your inbox 🚀"
              />
            </div>
          </>
        ) : (
          <div>
            <label className="node-label">AI Generation Prompt</label>
            <textarea
              rows={3}
              value={data.prompt || ""}
              onChange={(e) => updateField("prompt", e.target.value)}
              placeholder="e.g. Answer questions helpfully and politely invite them to DM us for a discount..."
            />
          </div>
        )}
      </div>
    </NodeBase>
  );
}
