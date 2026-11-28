import { useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import {
  Instagram,
  Eye,
  Copy,
  Upload,
  Image,
  Film,
  Layers,
  Clock,
  X,
  Loader2,
  Hash,
  Plus,
  Lock,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useNodeForm } from "../../hooks/useNodeForm";
import NodeBase from "../NodeBase";
import { useDuplicateSubgraph } from "../../hooks/useDuplicateSubgraph";
import InstagramPreview from "../../preview/InstagramPreview";
import { uploadMediaApi } from "../../../../api/uploadApi";

export default function InstagramNode({ id, data, selected }) {
  const { updateField, updateFields } = useNodeForm(id);
  const { duplicateFromNode } = useDuplicateSubgraph();
  const [showPreview, setShowPreview] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [hashtagInput, setHashtagInput] = useState("");
  const fileInputRef = useRef(null);
  const hasAutoPopulated = useRef(false);

  const integrationDetail = useSelector((state) => state?.integration?.details);

  // Auto-populate credentialId from active integration if not already set
  useEffect(() => {
    if (hasAutoPopulated.current) return;

    const resolvedCredId =
      integrationDetail?.credentialId ||
      integrationDetail?.credentailId?._id ||
      integrationDetail?.credentailId ||
      integrationDetail?._id;

    if (resolvedCredId && !data.credentialId) {
      hasAutoPopulated.current = true;
      const updates = { credentialId: resolvedCredId.toString() };
      if (integrationDetail.igUserId && !data.igUserId) {
        updates.igUserId = integrationDetail.igUserId.toString();
      }
      if (updateFields) {
        updateFields(updates);
      } else {
        updateField("credentialId", resolvedCredId.toString());
      }
    }
  }, [integrationDetail, data.credentialId, data.igUserId, updateFields, updateField]);

  const postType = data.postType || "post";
  const isLocked =
    Boolean(data.isWorkflowLocked) ||
    data.workflowStatus === "running" ||
    data.workflowStatus === "completed" ||
    data.workflowStatus === "scheduled" ||
    data.workflowStatus === "paused";
  const isMultiMedia = postType === "carousel";
  const accept =
    postType === "reel"
      ? "video/*"
      : postType === "story"
        ? "image/*,video/*"
        : isMultiMedia
          ? "image/*,video/*"
          : "image/*,video/*";

  const rawHashtags = Array.isArray(data.hashtags)
    ? data.hashtags
    : typeof data.hashtags === "string" && data.hashtags.trim()
    ? data.hashtags.split(/[\s,]+/).filter(Boolean)
    : [];

  const handleAddHashtag = (val) => {
    const raw = (val !== undefined ? val : hashtagInput).trim();
    if (!raw) return;
    const tokens = raw
      .split(/[\s,]+/)
      .map((t) => t.trim().replace(/^#*/, "#"))
      .filter((t) => t.length > 1);

    const merged = Array.from(new Set([...rawHashtags, ...tokens]));
    updateField("hashtags", merged);
    setHashtagInput("");
  };

  const handleRemoveHashtag = (index) => {
    const next = rawHashtags.filter((_, i) => i !== index);
    updateField("hashtags", next);
  };

  const handleHashtagKeyDown = (e) => {
    if (e.key === "Enter" || e.key === " " || e.key === ",") {
      e.preventDefault();
      handleAddHashtag();
    }
  };

  const handleFileUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    setUploading(true);
    try {
      const uploadedList = [];
      for (const file of files) {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("folderName", "instagram-media");

        const res = await uploadMediaApi(formData);
        const uploadedUrl = res.data?.file?.url || res.data?.url;
        if (uploadedUrl) {
          uploadedList.push({
            url: uploadedUrl,
            type: file.type.startsWith("video") ? "video" : "image",
            name: file.name,
          });
        }
      }

      if (isMultiMedia) {
        const existing = Array.isArray(data.media) ? data.media : [];
        const merged = [...existing, ...uploadedList].slice(0, 10);
        updateField("media", merged);
        if (merged.length > 0 && merged[0]?.url) {
          updateField("mediaUrl", merged[0].url);
        }
      } else {
        if (uploadedList.length > 0) {
          updateField("media", [uploadedList[0]]);
          updateField("mediaUrl", uploadedList[0].url);
        }
      }
    } catch (err) {
      console.error("[INSTAGRAM NODE MEDIA UPLOAD ERROR]", err);
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleRemoveMedia = (index) => {
    const updated = [...(data.media || [])];
    updated.splice(index, 1);
    updateField("media", updated);
    if (updated.length > 0 && updated[0]?.url) {
      updateField("mediaUrl", updated[0].url);
    } else {
      updateField("mediaUrl", "");
    }
  };

  const handleMoveMedia = (index, direction) => {
    if (isLocked) return;
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= (data.media || []).length) return;
    const updated = [...(data.media || [])];
    const [movedItem] = updated.splice(index, 1);
    updated.splice(targetIndex, 0, movedItem);
    updateField("media", updated);
    if (updated.length > 0 && updated[0]?.url) {
      updateField("mediaUrl", updated[0].url);
    }
  };

  useEffect(() => {
    const media = data.media;
    if (Array.isArray(media) && !isMultiMedia && media.length > 1) {
      updateField("media", media.slice(0, 1));
    }
  }, [postType]);

  const postTypes = [
    { value: "post", label: "Post (1:1)", icon: Image },
    { value: "reel", label: "Reel (9:16)", icon: Film },
    { value: "carousel", label: "Carousel", icon: Layers },
    { value: "story", label: "Story", icon: Clock },
  ];

  return (
    <NodeBase
      id={id}
      title="Instagram Post"
      badge="ACTION"
      icon={<Instagram className="w-4 h-4 text-pink-400" />}
      data={data}
      selected={selected}
      handles={[
        { id: "in", type: "target", offset: 50 },
        { id: "comments", type: "source", offset: 50 },
      ]}
      actions={[
        {
          id: "preview",
          className: "node-preview-btn",
          title: "Preview Post UI",
          btnName: <Eye className="w-3.5 h-3.5 text-purple-300" />,
          onClick: () => setShowPreview(true),
        },
        {
          id: "replicate-chain",
          className: "node-plus-btn",
          title: "Replicate chain",
          btnName: <Copy className="w-3.5 h-3.5 text-cyan-300" />,
          onClick: () => duplicateFromNode(id),
        },
      ]}
    >
      <div className="space-y-3">
        {/* Lock indicator banner when stage is running or completed or scheduled */}
        {isLocked && (
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-300">
            <Lock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>Post locked ({data.workflowStatus === "completed" ? "Published" : data.workflowStatus || "in progress"})</span>
          </div>
        )}

        {/* Published Post Info Badge */}
        {(data.postId || data.publishedPostId) && (
          <div className="flex items-center justify-between p-2 rounded-lg bg-pink-500/10 border border-pink-500/20 text-xs">
            <div className="flex items-center gap-1.5 text-pink-300">
              <Instagram className="w-3.5 h-3.5 text-pink-400" />
              <span className="font-mono text-[11px]">ID: {data.postId || data.publishedPostId}</span>
            </div>
            <a
              href={`https://www.instagram.com/p/${data.postId || data.publishedPostId}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[11px] text-pink-400 hover:text-pink-200"
            >
              <span>View Post</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        )}

        {/* Post Type Selector */}
        <div>
          <label className="node-label">Content Format</label>
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#080C14]/90 border border-white/10">
            {postTypes.map((pt) => {
              const Icon = pt.icon;
              const isActive = postType === pt.value;
              return (
                <button
                  key={pt.value}
                  type="button"
                  disabled={isLocked}
                  onClick={() => !isLocked && updateField("postType", pt.value)}
                  className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-semibold transition-all ${
                    isLocked ? "cursor-not-allowed opacity-60" : "cursor-pointer"
                  } ${
                    isActive
                      ? "bg-gradient-to-r from-pink-500 via-rose-500 to-amber-500 text-white shadow-md shadow-pink-500/20"
                      : "text-[#94A3B8] hover:text-white hover:bg-white/[0.04]"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{pt.label.split(" ")[0]}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Media Upload Area */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="node-label mb-0">Media Asset</label>
            <span className="text-[10px] text-[#94A3B8] font-medium">
              {uploading
                ? "Uploading to S3..."
                : isLocked
                ? "Locked (Published)"
                : postType === "reel"
                ? "MP4 Video"
                : isMultiMedia
                ? "Up to 10 files"
                : "Image or Video"}
            </span>
          </div>

          <input
            type="file"
            ref={fileInputRef}
            accept={accept}
            multiple={isMultiMedia}
            onChange={handleFileUpload}
            disabled={uploading || isLocked}
            className="hidden"
          />

          <div
            onClick={() => !uploading && !isLocked && fileInputRef.current?.click()}
            className={`media-dropzone group ${
              isLocked
                ? "opacity-60 cursor-not-allowed"
                : uploading
                ? "opacity-60 cursor-wait"
                : ""
            }`}
          >
            <div className="flex flex-col items-center justify-center gap-1.5 py-1">
              <div className="w-8 h-8 rounded-lg bg-pink-500/10 border border-pink-500/20 text-pink-400 flex items-center justify-center group-hover:scale-105 transition-transform">
                {uploading ? (
                  <Loader2 className="w-4 h-4 animate-spin text-pink-400" />
                ) : (
                  <Upload className="w-4 h-4" />
                )}
              </div>
              <p className="text-xs font-semibold text-[#F8FAFC]">
                {uploading
                  ? "Uploading..."
                  : isLocked
                  ? "Media Asset Locked"
                  : data.media?.length
                  ? "Add More Media"
                  : "Upload Media Asset"}
              </p>
              <p className="text-[10px] text-[#64748B]">
                {uploading ? "Securing permanent CDN URL" : isLocked ? "Post in flight or published" : "Click or drag files here"}
              </p>
            </div>
          </div>

          {/* Media Thumbnails Row */}
          {Array.isArray(data.media) && data.media.length > 0 && (
            <div className="space-y-1.5 mt-2">
              {isMultiMedia && data.media.length > 1 && (
                <div className="flex items-center justify-between text-[11px] text-[#94A3B8] px-0.5">
                  <span className="text-cyan-400 font-medium flex items-center gap-1">
                    <Layers className="w-3 h-3" />
                    Carousel Slides ({data.media.length}/10)
                  </span>
                  <span className="text-[10px] text-[#64748B]">Use arrows to reorder</span>
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                {data.media.map((m, i) => (
                  <div
                    key={i}
                    className="relative group/thumb w-16 h-16 rounded-xl overflow-hidden bg-[#080C14] border border-white/10 hover:border-cyan-500/50 transition-all shadow-md"
                  >
                    {m.type === "image" ? (
                      <img src={m.url} alt={`Slide ${i + 1}`} className="w-full h-full object-cover" />
                    ) : (
                      <video src={m.url} className="w-full h-full object-cover" />
                    )}

                    {/* Slide Number Badge */}
                    <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded text-[9px] font-bold bg-black/80 text-cyan-300 border border-cyan-500/30 backdrop-blur-sm pointer-events-none">
                      #{i + 1}
                    </span>

                    {/* Media Type Badge */}
                    <span className="absolute bottom-1 left-1 px-1 py-0.2 rounded text-[8px] font-bold bg-black/70 text-white/80 backdrop-blur-sm pointer-events-none">
                      {m.type === "video" ? "VID" : "IMG"}
                    </span>

                    {!isLocked && (
                      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover/thumb:opacity-100 transition-opacity flex flex-col justify-between p-1">
                        {/* Top controls: Remove button */}
                        <div className="flex justify-end">
                          <button
                            type="button"
                            className="w-5 h-5 rounded-full bg-red-500/80 hover:bg-red-500 text-white flex items-center justify-center transition-transform hover:scale-110 cursor-pointer"
                            title="Remove media"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRemoveMedia(i);
                            }}
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>

                        {/* Bottom controls: Move left/right arrows for reordering */}
                        {isMultiMedia && data.media.length > 1 && (
                          <div className="flex items-center justify-between gap-1">
                            <button
                              type="button"
                              disabled={i === 0}
                              className="w-5 h-5 rounded bg-black/80 hover:bg-cyan-500 text-white flex items-center justify-center transition-colors disabled:opacity-20 disabled:cursor-not-allowed cursor-pointer"
                              title="Move slide left"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleMoveMedia(i, -1);
                              }}
                            >
                              <ChevronLeft className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              disabled={i === data.media.length - 1}
                              className="w-5 h-5 rounded bg-black/80 hover:bg-cyan-500 text-white flex items-center justify-center transition-colors disabled:opacity-20 disabled:cursor-not-allowed cursor-pointer"
                              title="Move slide right"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleMoveMedia(i, 1);
                              }}
                            >
                              <ChevronRight className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Caption */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="node-label mb-0">Caption</label>
            <button
              type="button"
              onClick={() => setShowPreview(true)}
              className="text-[11px] font-semibold text-pink-400 hover:text-pink-300 flex items-center gap-1 cursor-pointer transition-colors"
            >
              <Eye className="w-3 h-3" />
              <span>Preview</span>
            </button>
          </div>
          <textarea
            rows={2}
            disabled={isLocked}
            readOnly={isLocked}
            value={data.caption || ""}
            onChange={(e) => !isLocked && updateField("caption", e.target.value)}
            placeholder="Write your engaging caption..."
            className={isLocked ? "opacity-75 cursor-not-allowed bg-white/[0.02]" : ""}
          />
        </div>

        {/* Hashtags Input Builder */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <div className="flex items-center gap-1">
              <Hash className="w-3 h-3 text-pink-400" />
              <label className="node-label mb-0">Hashtags</label>
            </div>
            <span className="text-[10px] text-gray-400">{isLocked ? "Locked" : "Enter, space, or comma"}</span>
          </div>

          <div className="p-2 rounded-xl bg-[#080C14]/90 border border-white/10 space-y-2 focus-within:border-pink-500/50 transition-colors">
            {rawHashtags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {rawHashtags.map((tag, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-pink-500/15 text-pink-300 border border-pink-500/30"
                  >
                    <span>{tag}</span>
                    {!isLocked && (
                      <button
                        type="button"
                        onClick={() => handleRemoveHashtag(idx)}
                        className="hover:text-pink-100 hover:bg-pink-500/30 rounded p-0.5 transition-colors cursor-pointer"
                      >
                        <X className="w-2.5 h-2.5" />
                      </button>
                    )}
                  </span>
                ))}
              </div>
            )}
            {!isLocked && (
              <div className="flex items-center gap-1.5">
                <input
                  value={hashtagInput}
                  onChange={(e) => setHashtagInput(e.target.value)}
                  onKeyDown={handleHashtagKeyDown}
                  onBlur={() => handleAddHashtag()}
                  placeholder={rawHashtags.length === 0 ? "e.g. #marketing #growth..." : "Add hashtag..."}
                  className="flex-1 bg-transparent text-xs text-white placeholder-gray-500 outline-none p-0 border-0 focus:ring-0"
                />
                {hashtagInput.trim() && (
                  <button
                    type="button"
                    onClick={() => handleAddHashtag()}
                    className="p-1 rounded bg-pink-500/20 text-pink-300 hover:bg-pink-500/30 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {showPreview && (
        <InstagramPreview
          data={data}
          onClose={() => setShowPreview(false)}
        />
      )}
    </NodeBase>
  );
}
