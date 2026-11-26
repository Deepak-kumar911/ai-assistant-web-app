// pages/CommentWorkflow.jsx
import { useState, useEffect, useMemo, useRef } from "react";
import { useNavigate, useSearchParams, useParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  MessageSquare,
  Zap,
  Plus,
  Filter,
  Search,
  Instagram,
  Sparkles,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  MoreVertical,
  Play,
  Trash2,
  Eye,
  CheckCircle2,
  AlertCircle,
  Pause,
  RefreshCw,
  Layers,
  ArrowRight,
  Loader2,
  ExternalLink,
  MessageCircle,
  Send,
  Radio,
} from "lucide-react";
import WorkflowSetup from "./WorkflowSetup";
import { workflowService } from "../../../services/workflowService";
import LoadingSpinner from "../../../components/common/LoadingSpinner";
import Toast from "../../../components/common/Toast";

export default function CommentWorkflow(props) {
  const [searchParams] = useSearchParams();
  const workflowId = searchParams.get("workflowId");

  // If workflowId is present in URL, mount the visual Workflow Canvas in comment-workflow mode
  if (workflowId) {
    return <WorkflowSetup {...props} workflowMode="comment-workflow" />;
  }

  // Otherwise, render the Comment Automations List view
  return <CommentWorkflowListView {...props} />;
}

function CommentWorkflowListView() {
  const navigate = useNavigate();
  const { platformId } = useParams();
  const [workflows, setWorkflows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [toast, setToast] = useState(null);
  const [activeMenuId, setActiveMenuId] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const menuRef = useRef(null);

  // Reset to page 1 on filter or search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter, sourceFilter]);

  useEffect(() => {
    fetchCommentWorkflows();
  }, []);

  // Close 3-dot menu on outside click
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setActiveMenuId(null);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const showToast = (message, type = "info") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchCommentWorkflows = async () => {
    setLoading(true);
    try {
      // Query workflows filtered by instagram platform
      const data = await workflowService.getAllWorkflows({ workflowPlatform: "instagram" });
      const rawList = Array.isArray(data) ? data : data?.data || [];

      // Unified Aggregation:
      // 1. Dedicated comment workflows (workflowType === 'comment-workflow' or type === 'instagram-comment')
      // 2. Published/Completed post schedulers that contain a comment reply node
      const commentItems = rawList
        .filter((wf) => {
          const isExplicitCommentWf =
            wf.workflowType === "comment-workflow" ||
            wf.type === "instagram-comment";

          const hasCommentNode = wf.nodes?.some(
            (n) => n.type === "commentReply" || n.type?.includes("comment")
          );

          const isPublishedPostWithComment =
            hasCommentNode &&
            (wf.status === "completed" ||
              wf.status === "active" ||
              Boolean(wf.targetEntityId) ||
              Boolean(wf.publishedPostId));

          return isExplicitCommentWf || isPublishedPostWithComment;
        })
        .map((wf) => {
          const isExplicitCommentWf =
            wf.workflowType === "comment-workflow" ||
            wf.type === "instagram-comment";

          const commentNode = wf.nodes?.find(
            (n) => n.type === "commentReply" || n.type?.includes("comment")
          );
          const selectPostNode = wf.nodes?.find(
            (n) => n.type === "selectPost" || n.type?.includes("select")
          );
          const dmNode = wf.nodes?.find(
            (n) => n.type === "dmReply" || n.type?.includes("dm")
          );
          const igNode = wf.nodes?.find(
            (n) => n.type === "instagram" || n.type?.includes("publish")
          );

          // Linked target post ID
          const linkedPostId =
            wf.targetEntityId ||
            wf.publishedPostId ||
            selectPostNode?.data?.selectedPostId ||
            selectPostNode?.config?.selectedPostId ||
            commentNode?.data?.selectedPostId ||
            commentNode?.config?.postId ||
            igNode?.data?.publishedPostId ||
            null;

          // Keywords
          const keywords =
            commentNode?.data?.keywords ||
            commentNode?.config?.keywords ||
            [];
          const keywordList = Array.isArray(keywords)
            ? keywords
            : typeof keywords === "string" && keywords.trim()
            ? keywords.split(",").map((k) => k.trim())
            : [];

          // Reply mode
          const hasDm = Boolean(
            dmNode ||
              commentNode?.data?.sendDm ||
              commentNode?.config?.sendDm ||
              commentNode?.data?.replyInDm
          );
          const replyMode = hasDm ? "Comment + DM" : "Public Comment";

          // Source
          const source = isExplicitCommentWf
            ? "Comment Workflow"
            : "Post Scheduler";

          // Formatted date
          const updatedAtStr = wf.updatedAt || wf.createdAt;
          const formattedDate = updatedAtStr
            ? new Date(updatedAtStr).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })
            : "Recent";

          return {
            ...wf,
            displayName: wf.name || "Untitled Comment Automation",
            source,
            isExplicitCommentWf,
            linkedPostId,
            keywordList,
            replyMode,
            hasDm,
            formattedDate,
            status: wf.status || "active",
          };
        });

      setWorkflows(commentItems);
    } catch (err) {
      console.error("[FETCH COMMENT WORKFLOWS ERROR]", err);
      showToast("Failed to load comment automations", "error");
    } finally {
      setLoading(false);
    }
  };

  const filteredWorkflows = useMemo(() => {
    return workflows.filter((wf) => {
      const matchesSearch =
        wf.displayName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (wf.linkedPostId && wf.linkedPostId.toLowerCase().includes(searchTerm.toLowerCase())) ||
        wf.keywordList.some((k) => k.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchesStatus =
        statusFilter === "all" ||
        wf.status.toLowerCase() === statusFilter.toLowerCase();

      const matchesSource =
        sourceFilter === "all" ||
        (sourceFilter === "comment-workflow" && wf.isExplicitCommentWf) ||
        (sourceFilter === "post-scheduler" && !wf.isExplicitCommentWf);

      return matchesSearch && matchesStatus && matchesSource;
    });
  }, [workflows, searchTerm, statusFilter, sourceFilter]);

  const totalItems = filteredWorkflows.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedWorkflows = useMemo(() => {
    const startIndex = (safePage - 1) * pageSize;
    return filteredWorkflows.slice(startIndex, startIndex + pageSize);
  }, [filteredWorkflows, safePage, pageSize]);

  const startItem = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endItem = Math.min(safePage * pageSize, totalItems);

  // Statistics
  const stats = useMemo(() => {
    const total = workflows.length;
    const active = workflows.filter(
      (w) => w.status === "active" || w.status === "scheduled" || w.status === "completed"
    ).length;
    const paused = workflows.filter((w) => w.status === "paused").length;
    const fromPostScheduler = workflows.filter((w) => !w.isExplicitCommentWf).length;
    return { total, active, paused, fromPostScheduler };
  }, [workflows]);

  const handleCreateNew = () => {
    const targetPlatformId = platformId || "instagram";
    navigate(
      `/ai-agent/integration/${targetPlatformId}/instagram/comments-workflows?workflowId=new`
    );
  };

  const handleViewWorkflow = (wf) => {
    const targetPlatformId = platformId || "instagram";
    const path = wf.isExplicitCommentWf ? "comments-workflows" : "post-scheduler";
    navigate(
      `/ai-agent/integration/${targetPlatformId}/instagram/${path}?workflowId=${wf._id}`
    );
  };

  const handleTogglePause = async (wf) => {
    setActiveMenuId(null);
    const newStatus = wf.status === "paused" ? "active" : "paused";
    try {
      await workflowService.updateWorkflow(wf._id, { status: newStatus });
      showToast(
        newStatus === "paused" ? "Automation paused" : "Automation resumed and listening",
        "success"
      );
      fetchCommentWorkflows();
    } catch (err) {
      showToast("Failed to update automation status", "error");
    }
  };

  const handleDeleteWorkflow = async (wfId) => {
    setActiveMenuId(null);
    if (!window.confirm("Are you sure you want to delete this comment automation?")) return;
    try {
      await workflowService.deleteWorkflow(wfId);
      showToast("Comment automation deleted successfully", "success");
      setWorkflows((prev) => prev.filter((w) => w._id !== wfId));
    } catch (err) {
      showToast("Failed to delete comment automation", "error");
    }
  };

  const renderStatusBadge = (status) => {
    switch (status?.toLowerCase()) {
      case "active":
      case "completed":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Active (Listening)
          </span>
        );
      case "paused":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/30">
            <Pause className="w-3 h-3" />
            Paused
          </span>
        );
      case "failed":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-500/15 text-rose-400 border border-rose-500/30">
            <AlertCircle className="w-3 h-3" />
            Failed
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-500/15 text-slate-400 border border-slate-500/30">
            Draft
          </span>
        );
    }
  };

  return (
    <div className="w-full min-h-[calc(100vh-4.25rem)] bg-[#080C14] text-[#F8FAFC] p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Toast Notification */}
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      {/* Top Banner / Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-white/10">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-500/20 to-blue-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center gap-2">
                Comment Automations
                <span className="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-cyan-500/15 text-cyan-400 border border-cyan-500/30">
                  Instagram
                </span>
              </h1>
              <p className="text-xs sm:text-sm text-[#94A3B8]">
                Auto-reply to Instagram comments, capture leads, and trigger instant direct messages
              </p>
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={fetchCommentWorkflows}
            disabled={loading}
            className="p-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-[#94A3B8] hover:text-white transition-all cursor-pointer"
            title="Refresh automations"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>

          <button
            type="button"
            onClick={handleCreateNew}
            className="px-4 py-2.5 bg-gradient-to-r from-cyan-500 to-cyan-400 hover:from-cyan-400 hover:to-cyan-300 text-[#080C14] font-bold text-xs sm:text-sm rounded-xl transition-all shadow-lg shadow-cyan-500/20 flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Comment Automation</span>
          </button>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Total Automations */}
        <div className="p-4 rounded-xl bg-[#0F172A]/80 border border-white/10 flex items-center justify-between">
          <div>
            <p className="text-xs text-[#94A3B8] font-medium">Total Automations</p>
            <h3 className="text-2xl font-black text-white mt-1">{stats.total}</h3>
          </div>
          <div className="w-10 h-10 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-cyan-400">
            <Layers className="w-5 h-5" />
          </div>
        </div>

        {/* Active Listening */}
        <div className="p-4 rounded-xl bg-[#0F172A]/80 border border-white/10 flex items-center justify-between">
          <div>
            <p className="text-xs text-[#94A3B8] font-medium">Active (Listening)</p>
            <h3 className="text-2xl font-black text-emerald-400 mt-1">{stats.active}</h3>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <Radio className="w-5 h-5" />
          </div>
        </div>

        {/* Paused */}
        <div className="p-4 rounded-xl bg-[#0F172A]/80 border border-white/10 flex items-center justify-between">
          <div>
            <p className="text-xs text-[#94A3B8] font-medium">Paused</p>
            <h3 className="text-2xl font-black text-amber-400 mt-1">{stats.paused}</h3>
          </div>
          <div className="w-10 h-10 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
            <Pause className="w-5 h-5" />
          </div>
        </div>

        {/* From Published Posts */}
        <div className="p-4 rounded-xl bg-[#0F172A]/80 border border-white/10 flex items-center justify-between">
          <div>
            <p className="text-xs text-[#94A3B8] font-medium">From Published Posts</p>
            <h3 className="text-2xl font-black text-blue-400 mt-1">{stats.fromPostScheduler}</h3>
          </div>
          <div className="w-10 h-10 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
            <Instagram className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-3 sm:p-4 rounded-xl bg-[#0F172A]/80 border border-white/10 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by workflow name, keyword, or post ID..."
            className="w-full bg-[#080C14] border border-white/10 focus:border-cyan-500/60 rounded-lg pl-10 pr-4 py-2 text-xs sm:text-sm text-white placeholder-[#64748B] outline-none transition-all"
          />
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2">
          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-[#080C14] border border-white/10 text-xs sm:text-sm text-[#94A3B8] focus:text-white rounded-lg px-3 py-2 outline-none cursor-pointer hover:border-white/20 transition-all"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active (Listening)</option>
            <option value="paused">Paused</option>
            <option value="draft">Draft</option>
          </select>

          {/* Source Filter */}
          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            className="bg-[#080C14] border border-white/10 text-xs sm:text-sm text-[#94A3B8] focus:text-white rounded-lg px-3 py-2 outline-none cursor-pointer hover:border-white/20 transition-all"
          >
            <option value="all">All Sources</option>
            <option value="comment-workflow">Dedicated Workflows</option>
            <option value="post-scheduler">From Post Schedulers</option>
          </select>
        </div>
      </div>

      {/* Automations Table / List */}
      <div className="bg-[#0F172A]/80 border border-white/10 rounded-2xl overflow-hidden shadow-xl">
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
            <p className="text-xs text-[#94A3B8]">Loading comment automations...</p>
          </div>
        ) : filteredWorkflows.length === 0 ? (
          <div className="py-20 flex flex-col items-center justify-center text-center px-4">
            <div className="w-14 h-14 rounded-2xl bg-white/[0.03] border border-white/10 flex items-center justify-center text-[#64748B] mb-3">
              <MessageSquare className="w-7 h-7" />
            </div>
            <h3 className="text-base font-bold text-white mb-1">No Comment Automations Found</h3>
            <p className="text-xs text-[#94A3B8] max-w-sm mb-5">
              {searchTerm || statusFilter !== "all" || sourceFilter !== "all"
                ? "No automations matched your search criteria. Try resetting filters."
                : "Create an automation to instantly reply to comments and send direct messages."}
            </p>
            <button
              type="button"
              onClick={handleCreateNew}
              className="px-4 py-2 bg-gradient-to-r from-cyan-500 to-cyan-400 text-[#080C14] font-bold text-xs rounded-xl shadow-md transition-all cursor-pointer"
            >
              Create First Automation
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-[#080C14]/70 border-b border-white/10 text-[#94A3B8] text-[11px] uppercase tracking-wider font-semibold">
                <tr>
                  <th className="px-4 py-3.5">Automation & Source</th>
                  <th className="px-4 py-3.5">Linked Post</th>
                  <th className="px-4 py-3.5">Trigger Keywords</th>
                  <th className="px-4 py-3.5">Reply Mode</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Updated</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {paginatedWorkflows.map((wf) => (
                  <tr
                    key={wf._id}
                    className="hover:bg-white/[0.02] transition-colors group cursor-pointer"
                    onClick={() => handleViewWorkflow(wf)}
                  >
                    {/* Automation Name & Source */}
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                            wf.isExplicitCommentWf
                              ? "bg-cyan-500/10 border-cyan-500/25 text-cyan-400"
                              : "bg-blue-500/10 border-blue-500/25 text-blue-400"
                          }`}
                        >
                          {wf.isExplicitCommentWf ? (
                            <Zap className="w-4 h-4" />
                          ) : (
                            <Instagram className="w-4 h-4" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-white group-hover:text-cyan-400 transition-colors truncate max-w-xs sm:max-w-sm">
                            {wf.displayName}
                          </p>
                          <span className="inline-block mt-0.5 text-[10px] text-[#94A3B8] font-medium">
                            {wf.source}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Linked Post */}
                    <td className="px-4 py-3.5">
                      {wf.linkedPostId ? (
                        <div className="flex items-center gap-1.5 text-xs text-[#94A3B8]">
                          <Instagram className="w-3.5 h-3.5 text-pink-400 shrink-0" />
                          <span className="font-mono text-[11px] truncate max-w-[120px]" title={wf.linkedPostId}>
                            {wf.linkedPostId}
                          </span>
                        </div>
                      ) : (
                        <span className="text-[11px] text-[#64748B] italic">Any Post (All)</span>
                      )}
                    </td>

                    {/* Trigger Keywords */}
                    <td className="px-4 py-3.5">
                      {wf.keywordList && wf.keywordList.length > 0 ? (
                        <div className="flex flex-wrap gap-1 max-w-[180px]">
                          {wf.keywordList.slice(0, 3).map((kw, idx) => (
                            <span
                              key={idx}
                              className="px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-[11px] text-[#E2E8F0]"
                            >
                              {kw}
                            </span>
                          ))}
                          {wf.keywordList.length > 3 && (
                            <span className="px-1.5 py-0.5 text-[10px] text-[#94A3B8]">
                              +{wf.keywordList.length - 3}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-[11px] text-[#94A3B8]">All Comments</span>
                      )}
                    </td>

                    {/* Reply Mode */}
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-1.5">
                        {wf.hasDm ? (
                          <div className="flex items-center gap-1 text-cyan-400 text-xs font-medium">
                            <Send className="w-3.5 h-3.5" />
                            <span>Comment + DM</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1 text-[#94A3B8] text-xs font-medium">
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>Public Comment</span>
                          </div>
                        )}
                      </div>
                    </td>

                    {/* Status */}
                    <td className="px-4 py-3.5">
                      {renderStatusBadge(wf.status)}
                    </td>

                    {/* Updated */}
                    <td className="px-4 py-3.5 text-xs text-[#94A3B8]">
                      {wf.formattedDate}
                    </td>

                    {/* 3-Dot Actions */}
                    <td
                      className="px-4 py-3.5 text-right relative"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setActiveMenuId(activeMenuId === wf._id ? null : wf._id)
                        }
                        className="p-1.5 rounded-lg hover:bg-white/10 text-[#94A3B8] hover:text-white transition-colors cursor-pointer"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>

                      {/* Dropdown Menu */}
                      {activeMenuId === wf._id && (
                        <div
                          ref={menuRef}
                          className="absolute right-4 top-10 w-44 bg-[#0F172A] border border-white/15 rounded-xl shadow-2xl p-1 z-30 flex flex-col gap-0.5 text-xs"
                        >
                          <button
                            type="button"
                            onClick={() => handleViewWorkflow(wf)}
                            className="flex items-center gap-2 px-3 py-2 rounded-lg text-[#F8FAFC] hover:bg-white/10 transition-colors w-full text-left cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5 text-cyan-400" />
                            <span>View / Edit Flow</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleTogglePause(wf)}
                            className="flex items-center gap-2 px-3 py-2 rounded-lg text-[#F8FAFC] hover:bg-white/10 transition-colors w-full text-left cursor-pointer"
                          >
                            {wf.status === "paused" ? (
                              <>
                                <Play className="w-3.5 h-3.5 text-emerald-400" />
                                <span>Resume Flow</span>
                              </>
                            ) : (
                              <>
                                <Pause className="w-3.5 h-3.5 text-amber-400" />
                                <span>Pause Flow</span>
                              </>
                            )}
                          </button>

                          <div className="h-px bg-white/10 my-0.5" />

                          <button
                            type="button"
                            onClick={() => handleDeleteWorkflow(wf._id)}
                            className="flex items-center gap-2 px-3 py-2 rounded-lg text-rose-400 hover:bg-rose-500/10 transition-colors w-full text-left cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete Flow</span>
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        {filteredWorkflows.length > 0 && (
          <div className="bg-[#080C14]/70 border-t border-white/10 px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#94A3B8]">
            <p>
              Showing <span className="text-white font-semibold">{startItem}</span> to{" "}
              <span className="text-white font-semibold">{endItem}</span> of{" "}
              <span className="text-white font-semibold">{totalItems}</span> automations
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={safePage <= 1}
                className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 disabled:opacity-30 disabled:hover:bg-white/5 transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="font-semibold text-white px-2">
                Page {safePage} of {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={safePage >= totalPages}
                className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 disabled:opacity-30 disabled:hover:bg-white/5 transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
