import { useEffect, useState, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import {
  Instagram,
  RefreshCw,
  Image,
  Film,
  Layers,
  ExternalLink,
  CheckCircle2,
  Calendar,
  MessageCircle,
  Heart,
  X,
  Search,
  AlertCircle,
  Lock,
  Loader2,
} from "lucide-react";
import { useNodeForm } from "../../hooks/useNodeForm";
import NodeBase from "../NodeBase";
import { getInstagramMediaApi } from "../../../../api/integration/platformIntegrationApi";
import { workflowService } from "../../../../services/workflowService";

export default function SelectInstagramPostNode({ id, data, selected }) {
  const { updateField } = useNodeForm(id);
  const [mediaList, setMediaList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [fetchError, setFetchError] = useState("");
  const [selectionError, setSelectionError] = useState("");
  const [afterCursor, setAfterCursor] = useState(null);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [usedPostsMap, setUsedPostsMap] = useState(new Map());

  const selectedPostId = data.postId;
  const isLocked =
    Boolean(data.isWorkflowLocked) ||
    data.workflowStatus === "running" ||
    data.workflowStatus === "completed" ||
    data.workflowStatus === "scheduled" ||
    data.workflowStatus === "active" ||
    data.workflowStatus === "paused";

  // Fetch active workflows to detect already linked Instagram posts
  const fetchActiveWorkflows = useCallback(async () => {
    try {
      const allWfs = await workflowService.getAllWorkflows();
      const map = new Map();
      (allWfs || []).forEach((wf) => {
        if (wf.status === "inactive") return;
        const pId =
          wf.publishedPostId ||
          wf.nodes?.find(
            (n) => n.type === "selectInstagramPost" || n.type === "instagram"
          )?.data?.postId ||
          wf.nodes?.find(
            (n) => n.type === "selectInstagramPost" || n.type === "instagram"
          )?.config?.postId;
        if (pId) {
          map.set(String(pId).trim(), wf.name || wf.displayName || "Active Workflow");
        }
      });
      setUsedPostsMap(map);
    } catch (err) {
      console.warn("[FETCH ACTIVE WORKFLOWS WARNING]", err);
    }
  }, []);

  const fetchMedia = async (isLoadMore = false) => {
    if (isLoadMore) {
      if (loadingMore || !afterCursor) return;
      setLoadingMore(true);
    } else {
      setLoading(true);
      setFetchError("");
    }

    try {
      const params = { limit: 25 };
      if (isLoadMore && afterCursor) {
        params.after = afterCursor;
      }

      const res = await getInstagramMediaApi(params);
      const resData = res.data;

      if (resData?.success && Array.isArray(resData?.data)) {
        const incoming = resData.data;
        if (isLoadMore) {
          setMediaList((prev) => {
            const existingIds = new Set(prev.map((m) => m.id));
            const newItems = incoming.filter((m) => !existingIds.has(m.id));
            return [...prev, ...newItems];
          });
        } else {
          setMediaList(incoming);
        }

        const paging = resData.paging;
        setAfterCursor(paging?.after || paging?.cursors?.after || null);
        setHasNextPage(Boolean(paging?.hasNextPage ?? paging?.cursors?.after));
      } else if (resData?.warning) {
        setFetchError(resData.warning);
      }
    } catch (err) {
      console.warn("[FETCH INSTAGRAM MEDIA ERROR]", err);
      if (!isLoadMore) {
        setFetchError("Unable to connect to Instagram Media API. You can still enter a Post ID manually below.");
      }
    } finally {
      if (isLoadMore) {
        setLoadingMore(false);
      } else {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    fetchMedia();
    fetchActiveWorkflows();
  }, [fetchActiveWorkflows]);

  const handleOpenModal = () => {
    if (isLocked) return;
    setSelectionError("");
    setModalOpen(true);
    fetchActiveWorkflows();
    if (mediaList.length === 0) {
      fetchMedia();
    }
  };

  const handleSelectPost = (post) => {
    const existingWorkflowName = usedPostsMap.get(String(post.id).trim());
    if (existingWorkflowName) {
      setSelectionError(
        `This post is already linked to workflow "${existingWorkflowName}". Each Instagram post can only have one active automation workflow.`
      );
      return;
    }

    setSelectionError("");
    updateField("postId", post.id);
    updateField("mediaUrl", post.mediaUrl || post.thumbnailUrl);
    updateField("caption", post.caption);
    updateField("permalink", post.permalink);
    updateField("mediaType", post.mediaType);
    setModalOpen(false);
  };

  const handleManualPostIdChange = (val) => {
    const clean = val.trim();
    updateField("postId", clean);
    if (clean && usedPostsMap.has(clean)) {
      setSelectionError(
        `This post ID is already linked to workflow "${usedPostsMap.get(clean)}".`
      );
    } else {
      setSelectionError("");
    }
  };

  const handleScroll = (e) => {
    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
    if (scrollHeight - (scrollTop + clientHeight) < 120 && hasNextPage && !loadingMore && !loading) {
      fetchMedia(true);
    }
  };

  const filteredMedia = mediaList.filter((m) => {
    const q = searchTerm.toLowerCase();
    return (
      (m.caption || "").toLowerCase().includes(q) ||
      (m.id || "").toLowerCase().includes(q)
    );
  });

  return (
    <>
      <NodeBase
        id={id}
        title="Select Instagram Post"
        badge="TRIGGER"
        icon={<Instagram className="w-4 h-4 text-pink-400" />}
        data={data}
        selected={selected}
        handles={[{ id: "comments", type: "source", offset: 50 }]}
      >
        <div className="space-y-3">
          {/* Lock Indicator when stage is active/paused/completed */}
          {isLocked && (
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-300">
              <Lock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>Post linked & locked ({data.workflowStatus || "active"})</span>
            </div>
          )}

          {/* Validation warning */}
          {selectionError && (
            <div className="flex items-start gap-1.5 p-2 rounded-lg bg-rose-500/10 border border-rose-500/20 text-[11px] text-rose-300">
              <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
              <span className="leading-tight">{selectionError}</span>
            </div>
          )}

          {/* Active Selected Post View */}
          {selectedPostId ? (
            <div className="p-2.5 rounded-xl bg-[#080C14]/90 border border-white/10 space-y-2">
              <div className="flex items-start gap-2.5">
                {/* Media Thumbnail */}
                <div className="relative w-14 h-14 rounded-lg overflow-hidden bg-black/40 border border-white/10 shrink-0">
                  {data.mediaUrl ? (
                    <img
                      src={data.mediaUrl}
                      alt="Selected Post"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-pink-400">
                      <Image className="w-5 h-5" />
                    </div>
                  )}
                  {data.mediaType && (
                    <span className="absolute bottom-0.5 left-0.5 px-1 py-0.2 rounded text-[7px] font-bold bg-black/80 text-white uppercase">
                      {data.mediaType}
                    </span>
                  )}
                </div>

                {/* Post Details */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1 text-[11px] font-semibold text-emerald-400">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>Post Linked</span>
                  </div>
                  <p className="text-xs text-gray-300 line-clamp-2 mt-0.5 leading-snug">
                    {data.caption || "No caption on this post"}
                  </p>
                  <p className="text-[10px] text-gray-500 font-mono mt-0.5 truncate">
                    ID: {selectedPostId}
                  </p>
                </div>
              </div>

              {/* Actions Button Row */}
              <div className="flex items-center justify-between pt-1 border-t border-white/5">
                {!isLocked ? (
                  <button
                    type="button"
                    onClick={handleOpenModal}
                    className="text-[11px] font-medium text-pink-400 hover:text-pink-300 transition-colors cursor-pointer"
                  >
                    Change Post
                  </button>
                ) : (
                  <span className="text-[10px] text-gray-500">Switch to Draft to change</span>
                )}
                {data.permalink && (
                  <a
                    href={data.permalink}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[10px] text-gray-400 hover:text-white transition-colors"
                  >
                    <span>View on IG</span>
                    <ExternalLink className="w-2.5 h-2.5" />
                  </a>
                )}
              </div>
            </div>
          ) : (
            /* No Post Selected Placeholder */
            <div className="space-y-2">
              <button
                type="button"
                disabled={isLocked}
                onClick={handleOpenModal}
                className={`w-full py-3 px-3 rounded-xl bg-gradient-to-r from-pink-500/15 via-rose-500/15 to-purple-500/15 hover:from-pink-500/25 hover:to-purple-500/25 border border-pink-500/30 text-xs font-semibold text-pink-300 flex items-center justify-center gap-2 transition-all group shadow-sm ${
                  isLocked ? "opacity-50 cursor-not-allowed" : "cursor-pointer"
                }`}
              >
                <Instagram className="w-4 h-4 group-hover:scale-110 transition-transform" />
                <span>Select from Your Instagram Posts</span>
              </button>

              <div className="text-center">
                <span className="text-[10px] text-gray-500">or enter a post ID manually</span>
              </div>

              <input
                type="text"
                disabled={isLocked}
                value={data.postId || ""}
                onChange={(e) => handleManualPostIdChange(e.target.value)}
                placeholder="Paste Instagram Post ID..."
                className={`w-full text-xs ${isLocked ? "opacity-60 cursor-not-allowed" : ""}`}
              />
            </div>
          )}

          {/* Quick Refresh Status */}
          <div className="flex items-center justify-between text-[10px] text-gray-500 pt-0.5">
            <span>Listens for new comments</span>
            <button
              type="button"
              onClick={() => fetchMedia(false)}
              disabled={loading}
              className="hover:text-pink-400 flex items-center gap-1 transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-2.5 h-2.5 ${loading ? "animate-spin" : ""}`} />
              <span>{loading ? "Fetching..." : "Refresh"}</span>
            </button>
          </div>
        </div>
      </NodeBase>

      {/* Full-Screen Portal Modal: Published Instagram Posts Grid */}
      {modalOpen &&
        createPortal(
          <div className="fixed inset-0 z-[999999] flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
            <div className="relative w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl bg-[#0F172A] border border-white/15 shadow-2xl overflow-hidden">
              {/* Header */}
              <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between shrink-0 bg-white/[0.02]">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-pink-500/10 border border-pink-500/20 text-pink-400 flex items-center justify-center">
                    <Instagram className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">Select Instagram Post</h3>
                    <p className="text-[11px] text-gray-400">
                      Choose which published post to attach automated comment replies & DMs to
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Selection Error Banner */}
              {selectionError && (
                <div className="px-5 py-2.5 bg-rose-500/15 border-b border-rose-500/30 flex items-center gap-2 text-rose-300 text-xs shrink-0">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span className="flex-1">{selectionError}</span>
                  <button
                    type="button"
                    onClick={() => setSelectionError("")}
                    className="text-rose-400 hover:text-rose-200 text-xs cursor-pointer font-bold"
                  >
                    Dismiss
                  </button>
                </div>
              )}

              {/* Search Bar */}
              <div className="p-3 border-b border-white/10 bg-[#080C14]/50 flex items-center gap-2 shrink-0">
                <Search className="w-4 h-4 text-gray-400 ml-1" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search posts by caption or Post ID..."
                  className="w-full bg-transparent text-xs text-white placeholder-gray-500 outline-none p-0 border-0 focus:ring-0"
                />
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => setSearchTerm("")}
                    className="text-xs text-gray-400 hover:text-white mr-1 cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>

              {/* Posts Grid Container with Infinite Scroll */}
              <div
                onScroll={handleScroll}
                className="flex-1 overflow-y-auto p-4 custom-scrollbar"
              >
                {loading ? (
                  <div className="py-20 flex flex-col items-center justify-center gap-2 text-gray-400">
                    <Loader2 className="w-7 h-7 animate-spin text-pink-400" />
                    <span className="text-xs font-medium">Fetching your Instagram posts...</span>
                  </div>
                ) : fetchError ? (
                  <div className="py-12 text-center space-y-2">
                    <p className="text-xs text-amber-300 font-medium">{fetchError}</p>
                    <p className="text-[11px] text-gray-400">
                      You can close this modal and manually paste your Instagram Post ID.
                    </p>
                  </div>
                ) : filteredMedia.length === 0 ? (
                  <div className="py-16 text-center text-gray-400 text-xs">
                    No published posts found matching your search.
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {filteredMedia.map((post) => {
                      const isSelected = selectedPostId === post.id;
                      const existingWorkflowName = usedPostsMap.get(String(post.id).trim());
                      const isAlreadyUsed = Boolean(existingWorkflowName);

                      return (
                        <div
                          key={post.id}
                          onClick={() => handleSelectPost(post)}
                          className={`group relative flex flex-col rounded-xl overflow-hidden border transition-all cursor-pointer bg-[#080C14]/90 ${
                            isSelected
                              ? "border-pink-500 ring-2 ring-pink-500/40 shadow-lg shadow-pink-500/20"
                              : isAlreadyUsed
                              ? "border-amber-500/30 opacity-75 hover:opacity-100 bg-amber-500/[0.03]"
                              : "border-white/10 hover:border-pink-500/50 hover:bg-white/[0.03]"
                          }`}
                        >
                          {/* Thumbnail */}
                          <div className="relative aspect-square w-full overflow-hidden bg-black/60">
                            {post.thumbnailUrl || post.mediaUrl ? (
                              <img
                                src={post.thumbnailUrl || post.mediaUrl}
                                alt="Thumbnail"
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-pink-400">
                                <Image className="w-8 h-8" />
                              </div>
                            )}

                            {/* Media Type Badge */}
                            <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded text-[8px] font-bold bg-black/75 text-white backdrop-blur-sm uppercase">
                              {post.mediaType}
                            </span>

                            {/* In-Use Badge */}
                            {isAlreadyUsed && (
                              <div className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded text-[8px] font-semibold bg-amber-500/90 text-black backdrop-blur-sm shadow flex items-center gap-1">
                                <AlertCircle className="w-2.5 h-2.5" />
                                <span className="truncate max-w-[100px]">Active in: {existingWorkflowName}</span>
                              </div>
                            )}

                            {/* Selected Checkmark Badge */}
                            {isSelected && (
                              <div className="absolute inset-0 bg-pink-500/30 flex items-center justify-center">
                                <CheckCircle2 className="w-7 h-7 text-white drop-shadow-md" />
                              </div>
                            )}
                          </div>

                          {/* Caption snippet & stats */}
                          <div className="p-2.5 flex-1 flex flex-col justify-between space-y-1.5">
                            <p className="text-[11px] text-gray-200 line-clamp-2 leading-snug">
                              {post.caption || "No caption"}
                            </p>

                            <div className="flex items-center justify-between text-[10px] text-gray-400 pt-1 border-t border-white/5">
                              <span className="flex items-center gap-1">
                                <Calendar className="w-2.5 h-2.5" />
                                <span>{new Date(post.timestamp).toLocaleDateString()}</span>
                              </span>
                              <div className="flex items-center gap-2">
                                {post.commentsCount > 0 && (
                                  <span className="flex items-center gap-0.5">
                                    <MessageCircle className="w-2.5 h-2.5" />
                                    <span>{post.commentsCount}</span>
                                  </span>
                                )}
                                {post.likeCount > 0 && (
                                  <span className="flex items-center gap-0.5">
                                    <Heart className="w-2.5 h-2.5" />
                                    <span>{post.likeCount}</span>
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Loading More Indicator & Manual Load More Button */}
                {loadingMore && (
                  <div className="py-4 flex items-center justify-center gap-2 text-pink-400 text-xs">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Loading older Instagram posts...</span>
                  </div>
                )}

                {hasNextPage && !loadingMore && !loading && (
                  <div className="py-3 text-center">
                    <button
                      type="button"
                      onClick={() => fetchMedia(true)}
                      className="px-4 py-1.5 rounded-lg bg-pink-500/15 hover:bg-pink-500/25 border border-pink-500/30 text-pink-300 text-xs font-semibold transition-all cursor-pointer"
                    >
                      Load More Posts
                    </button>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="px-5 py-3 border-t border-white/10 bg-white/[0.02] flex items-center justify-between shrink-0">
                <span className="text-[11px] text-gray-400">
                  {mediaList.length} posts loaded {hasNextPage ? "• Scroll down to load older posts" : "• All recent posts loaded"}
                </span>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-3.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-white transition-colors cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}

