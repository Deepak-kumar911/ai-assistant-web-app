// pages/PostScheduler.jsx
import { useState, useEffect, useMemo, useRef } from "react";
import { useNavigate, useSearchParams, useParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Calendar,
  Clock,
  Image,
  Video,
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
} from "lucide-react";
import WorkflowSetup from "./WorkflowSetup";
import { workflowService } from "../../../services/workflowService";
import LoadingSpinner from "../../../components/common/LoadingSpinner";
import Toast from "../../../components/common/Toast";

export default function PostScheduler(props) {
  const [searchParams] = useSearchParams();
  const workflowId = searchParams.get("workflowId");

  // If workflowId is present in URL, mount the visual Workflow Canvas
  if (workflowId) {
    return <WorkflowSetup {...props} workflowMode="post-scheduler" />;
  }

  // Otherwise, render the Post Scheduler List view
  return <PostSchedulerListView {...props} />;
}

function PostSchedulerListView() {
  const navigate = useNavigate();
  const { platformId } = useParams();
  const [workflows, setWorkflows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [toast, setToast] = useState(null);
  const [activeMenuId, setActiveMenuId] = useState(null);
  const [executingId, setExecutingId] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const menuRef = useRef(null);

  // Reset to page 1 on filter or search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter]);

  useEffect(() => {
    fetchScheduledPosts();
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

  const fetchScheduledPosts = async () => {
    setLoading(true);
    try {
      const data = await workflowService.getAllWorkflows();
      const instagramPosts = (data || [])
        .filter(
          (wf) =>
            wf.type === "instagram-post" ||
            wf.type === "instagram" ||
            wf.nodes?.some((n) => n.type === "instagram" || n.type?.includes("instagram"))
        )
        .map((wf) => {
          const scheduleNode = wf.nodes?.find(
            (n) => n.type === "schedule" || n.type === "trigger.schedule"
          );
          const instagramNode = wf.nodes?.find(
            (n) => n.type === "instagram" || n.type === "action.instagram_publish_post"
          );

          // Extract post type
          const rawPostType =
            instagramNode?.data?.postType ||
            instagramNode?.config?.postType ||
            wf.postType ||
            "post";

          // Extract caption
          const caption =
            instagramNode?.data?.caption ||
            instagramNode?.config?.caption ||
            wf.caption ||
            "";

          // Extract media preview
          const media =
            instagramNode?.data?.media ||
            instagramNode?.config?.media ||
            wf.media ||
            [];
          const firstMediaUrl = Array.isArray(media) && media.length > 0
            ? typeof media[0] === "string"
              ? media[0]
              : media[0]?.url
            : null;

          // Extract schedule details
          const scheduleType =
            scheduleNode?.data?.scheduleType ||
            scheduleNode?.config?.scheduleType ||
            "instant";
          const scheduledDate =
            scheduleNode?.data?.scheduledDate ||
            scheduleNode?.config?.scheduledDate ||
            scheduleNode?.data?.date ||
            scheduleNode?.config?.date;
          const scheduledTime =
            scheduleNode?.data?.scheduledTime ||
            scheduleNode?.config?.scheduledTime ||
            scheduleNode?.data?.time ||
            scheduleNode?.config?.time;
          const rawScheduleIso =
            scheduleNode?.data?.scheduleTime ||
            scheduleNode?.config?.scheduleTime;

          let formattedScheduleAt = "Instant Execution";
          if (scheduleType === "future" || rawScheduleIso || scheduledDate) {
            try {
              const dateObj = rawScheduleIso
                ? new Date(rawScheduleIso)
                : new Date(`${scheduledDate || new Date().toISOString().split("T")[0]}T${scheduledTime || "10:00"}`);
              formattedScheduleAt = dateObj.toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              });
            } catch {
              formattedScheduleAt = scheduledDate ? `${scheduledDate} ${scheduledTime || ""}` : "Scheduled";
            }
          }

          // Format created at
          const createdAtStr = wf.createdAt
            ? new Date(wf.createdAt).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })
            : "Recent";

          return {
            ...wf,
            displayName: wf.name || "Untitled Scheduled Post",
            caption,
            firstMediaUrl,
            postType: rawPostType.toLowerCase(),
            scheduleAtText: formattedScheduleAt,
            scheduleType,
            createdAtText: createdAtStr,
            status: wf.status || "draft",
          };
        });

      setWorkflows(instagramPosts);
    } catch (err) {
      console.error("[FETCH POST SCHEDULES ERROR]", err);
      showToast("Failed to load post schedules", "error");
    } finally {
      setLoading(false);
    }
  };

  const filteredWorkflows = useMemo(() => {
    return workflows.filter((wf) => {
      const matchesSearch =
        wf.displayName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        wf.caption.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus =
        statusFilter === "all" ||
        wf.status.toLowerCase() === statusFilter.toLowerCase();
      return matchesSearch && matchesStatus;
    });
  }, [workflows, searchTerm, statusFilter]);

  const totalItems = filteredWorkflows.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedWorkflows = useMemo(() => {
    const startIndex = (safePage - 1) * pageSize;
    return filteredWorkflows.slice(startIndex, startIndex + pageSize);
  }, [filteredWorkflows, safePage, pageSize]);

  const startItem = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endItem = Math.min(safePage * pageSize, totalItems);

  // Statistics counts
  const stats = useMemo(() => {
    const total = workflows.length;
    const active = workflows.filter((w) => w.status === "scheduled" || w.status === "active").length;
    const drafts = workflows.filter((w) => w.status === "draft").length;
    const paused = workflows.filter((w) => w.status === "completed" || w.status === "paused").length;
    return { total, active, drafts, paused };
  }, [workflows]);

  const handleCreateNew = () => {
    const targetPlatformId = platformId || "instagram";
    navigate(
      `/ai-agent/integration/${targetPlatformId}/instagram/post-scheduler?workflowId=new`
    );
  };

  const handleViewWorkflow = (wfId) => {
    const targetPlatformId = platformId || "instagram";
    navigate(
      `/ai-agent/integration/${targetPlatformId}/instagram/post-scheduler?workflowId=${wfId}`
    );
  };

  const handleRunWorkflow = async (wfId) => {
    setExecutingId(wfId);
    setActiveMenuId(null);
    try {
      const res = await workflowService.runWorkflow(wfId);
      showToast("Post schedule executed successfully!", "success");
      fetchScheduledPosts();
    } catch (err) {
      const errMsg =
        err?.response?.data?.message || err?.message || "Failed to execute post workflow";
      showToast(errMsg, "error");
    } finally {
      setExecutingId(null);
    }
  };

  const handleTogglePause = async (wf) => {
    setActiveMenuId(null);
    const newStatus =
      wf.status === "paused"
        ? wf.scheduleType === "future"
          ? "scheduled"
          : "completed"
        : "paused";
    try {
      await workflowService.updateWorkflow(wf._id, { status: newStatus });
      showToast(
        newStatus === "paused" ? "Workflow paused" : "Workflow resumed successfully",
        "success"
      );
      fetchScheduledPosts();
    } catch (err) {
      showToast("Failed to update workflow status", "error");
    }
  };

  const handleDeleteWorkflow = async (wfId) => {
    setActiveMenuId(null);
    if (!window.confirm("Are you sure you want to delete this scheduled post?")) return;
    try {
      await workflowService.deleteWorkflow(wfId);
      showToast("Scheduled post deleted successfully", "success");
      setWorkflows((prev) => prev.filter((w) => w._id !== wfId));
    } catch (err) {
      showToast("Failed to delete post schedule", "error");
    }
  };

  const renderStatusBadge = (status) => {
    switch (status?.toLowerCase()) {
      case "scheduled":
      case "active":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-cyan-500/15 text-cyan-400 border border-cyan-500/30">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
            Scheduled
          </span>
        );
      case "running":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/30">
            <Loader2 className="w-3 h-3 animate-spin text-amber-400" />
            Running
          </span>
        );
      case "completed":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
            Completed
          </span>
        );
      case "failed":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-500/15 text-rose-400 border border-rose-500/30">
            <AlertCircle className="w-3 h-3 text-rose-400" />
            Failed
          </span>
        );
      case "paused":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/30">
            <Pause className="w-3 h-3" />
            Paused
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-500/15 text-slate-300 border border-slate-500/30">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
            Draft
          </span>
        );
    }
  };

  const renderPostTypeBadge = (postType) => {
    switch (postType) {
      case "reel":
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-xs font-medium bg-purple-500/10 text-purple-300 border border-purple-500/20">
            <Video className="w-3 h-3 text-purple-400" />
            Reel
          </span>
        );
      case "story":
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-xs font-medium bg-pink-500/10 text-pink-300 border border-pink-500/20">
            <Instagram className="w-3 h-3 text-pink-400" />
            Story
          </span>
        );
      case "carousel":
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-xs font-medium bg-amber-500/10 text-amber-300 border border-amber-500/20">
            <Layers className="w-3 h-3 text-amber-400" />
            Carousel
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-xs font-medium bg-cyan-500/10 text-cyan-300 border border-cyan-500/20">
            <Image className="w-3 h-3 text-cyan-400" />
            Post
          </span>
        );
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-cyan-500/20 to-pink-500/20 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shadow-sm">
              <Calendar className="w-4 h-4" />
            </div>
            Post Scheduler
          </h1>
          <p className="text-xs sm:text-sm text-[#94A3B8] mt-1">
            Manage, schedule, and automate your Instagram posts and lead workflows
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={fetchScheduledPosts}
            className="p-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-[#94A3B8] hover:text-white transition-all cursor-pointer"
            title="Refresh list"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin text-cyan-400" : ""}`} />
          </button>

          <button
            type="button"
            onClick={handleCreateNew}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-cyan-400 hover:from-cyan-400 hover:to-cyan-300 text-[#080C14] text-xs sm:text-sm font-bold shadow-lg shadow-cyan-500/25 hover:shadow-cyan-500/40 transition-all flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create</span>
          </button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 rounded-2xl bg-[#0F172A]/70 border border-white/10 backdrop-blur-md">
          <span className="text-xs font-medium text-[#94A3B8]">Total Schedules</span>
          <p className="text-2xl font-bold text-white mt-1">{stats.total}</p>
        </div>
        <div className="p-4 rounded-2xl bg-[#0F172A]/70 border border-emerald-500/20 backdrop-blur-md">
          <span className="text-xs font-medium text-emerald-400">Active / Scheduled</span>
          <p className="text-2xl font-bold text-white mt-1">{stats.active}</p>
        </div>
        <div className="p-4 rounded-2xl bg-[#0F172A]/70 border border-amber-500/20 backdrop-blur-md">
          <span className="text-xs font-medium text-amber-400">Drafts</span>
          <p className="text-2xl font-bold text-white mt-1">{stats.drafts}</p>
        </div>
        <div className="p-4 rounded-2xl bg-[#0F172A]/70 border border-blue-500/20 backdrop-blur-md">
          <span className="text-xs font-medium text-blue-400">Completed</span>
          <p className="text-2xl font-bold text-white mt-1">{stats.paused}</p>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-[#0F172A]/60 p-3 rounded-2xl border border-white/10 backdrop-blur-md">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by post name or caption..."
            className="w-full pl-9 pr-3 py-2 bg-white/[0.04] border border-white/10 rounded-xl text-xs sm:text-sm text-white placeholder-gray-500 outline-none focus:border-cyan-500/60 transition-all"
          />
        </div>

        {/* Status Filter Select Dropdown */}
        <div className="flex items-center gap-2">
          <div className="relative">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="appearance-none bg-white/[0.04] hover:bg-white/[0.07] focus:bg-[#080C14] text-xs font-semibold text-white border border-white/10 focus:border-cyan-500/60 rounded-xl px-3 py-2 pr-8 outline-none cursor-pointer transition-all"
            >
              <option value="all" className="bg-[#0F172A] text-white">All Statuses</option>
              <option value="active" className="bg-[#0F172A] text-white">Scheduled / Active</option>
              <option value="draft" className="bg-[#0F172A] text-white">Draft</option>
              <option value="completed" className="bg-[#0F172A] text-white">Published / Completed</option>
              <option value="paused" className="bg-[#0F172A] text-white">Paused</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-[#94A3B8] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-[#0F172A]/80 border border-white/10 rounded-2xl overflow-hidden backdrop-blur-md shadow-xl">
        {loading ? (
          <div className="p-12 flex justify-center items-center">
            <LoadingSpinner />
          </div>
        ) : filteredWorkflows.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-white/[0.04] border border-white/10 flex items-center justify-center mx-auto text-gray-500">
              <Calendar className="w-6 h-6" />
            </div>
            <h3 className="text-base font-semibold text-white">No scheduled posts found</h3>
            <p className="text-xs text-[#94A3B8] max-w-sm mx-auto">
              {searchTerm || statusFilter !== "all"
                ? "Try adjusting your search query or status filter to find what you're looking for."
                : "Create your first automated Instagram post schedule to begin publishing automatically."}
            </p>
            <button
              type="button"
              onClick={handleCreateNew}
              className="mt-2 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-[#080C14] text-xs font-bold transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create</span>
            </button>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/10 bg-white/[0.02] text-[11px] font-bold text-[#94A3B8] uppercase tracking-wider">
                  <th className="py-3 px-4 sm:px-6">Name</th>
                  <th className="py-3 px-4">Post Type</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Schedule At</th>
                  <th className="py-3 px-4">Created At</th>
                  <th className="py-3 px-4 sm:px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-xs sm:text-sm">
                {paginatedWorkflows.map((wf) => (
                  <tr
                    key={wf._id}
                    className="hover:bg-white/[0.03] transition-colors group cursor-pointer"
                    onClick={() => handleViewWorkflow(wf._id)}
                  >
                    {/* Name & Caption Preview */}
                    <td className="py-3.5 px-4 sm:px-6">
                      <div className="flex items-center gap-3">
                        {wf.firstMediaUrl ? (
                          <img
                            src={wf.firstMediaUrl}
                            alt=""
                            className="w-10 h-10 rounded-lg object-cover border border-white/10 shrink-0"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-lg bg-white/[0.04] border border-white/10 flex items-center justify-center text-gray-500 shrink-0">
                            <Instagram className="w-5 h-5" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="font-semibold text-white group-hover:text-cyan-300 transition-colors truncate max-w-xs sm:max-w-md">
                            {wf.displayName}
                          </p>
                          {wf.caption && (
                            <p className="text-xs text-[#94A3B8] truncate max-w-xs sm:max-w-md mt-0.5">
                              {wf.caption}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Post Type */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {renderPostTypeBadge(wf.postType)}
                    </td>

                    {/* Status Badge */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {renderStatusBadge(wf.status)}
                    </td>

                    {/* Schedule At */}
                    <td className="py-3.5 px-4 whitespace-nowrap text-[#CBD5E1]">
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-cyan-400" />
                        <span>{wf.scheduleAtText}</span>
                      </div>
                    </td>

                    {/* Created At */}
                    <td className="py-3.5 px-4 whitespace-nowrap text-[#94A3B8]">
                      {wf.createdAtText}
                    </td>

                    {/* 3-Dot Actions Menu */}
                    <td
                      className="py-3.5 px-4 sm:px-6 text-right whitespace-nowrap relative"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setActiveMenuId(activeMenuId === wf._id ? null : wf._id)
                        }
                        className="p-1.5 rounded-lg text-[#94A3B8] hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer"
                        title="Actions"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>

                      {/* Dropdown Menu */}
                      <AnimatePresence>
                        {activeMenuId === wf._id && (
                          <motion.div
                            ref={menuRef}
                            initial={{ opacity: 0, scale: 0.95, y: -4 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: -4 }}
                            className="absolute right-6 top-10 w-44 bg-[#0F172A] border border-white/15 rounded-xl shadow-2xl p-1.5 z-30 space-y-0.5 text-left"
                          >
                            <button
                              type="button"
                              onClick={() => handleViewWorkflow(wf._id)}
                              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#E2E8F0] hover:bg-white/[0.08] hover:text-white transition-colors cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5 text-cyan-400" />
                              <span>View / Edit Flow</span>
                            </button>

                            {/* Resume option when workflow is paused */}
                            {wf.status === "paused" && (
                              <button
                                type="button"
                                onClick={() => handleTogglePause(wf)}
                                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#E2E8F0] hover:bg-emerald-500/15 hover:text-emerald-300 transition-colors cursor-pointer"
                              >
                                <Play className="w-3.5 h-3.5 text-emerald-400" />
                                <span>Resume Schedule</span>
                              </button>
                            )}

                            {/* Pause option when workflow is scheduled, active, or completed */}
                            {(wf.status === "scheduled" || wf.status === "active" || wf.status === "completed") && (
                              <button
                                type="button"
                                onClick={() => handleTogglePause(wf)}
                                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#E2E8F0] hover:bg-amber-500/15 hover:text-amber-300 transition-colors cursor-pointer"
                              >
                                <Pause className="w-3.5 h-3.5 text-amber-400" />
                                <span>Pause Schedule</span>
                              </button>
                            )}

                            {/* Run Now only when workflow is in draft or failed state */}
                            {(wf.status === "draft" || wf.status === "failed") && (
                              <button
                                type="button"
                                onClick={() => handleRunWorkflow(wf._id)}
                                disabled={executingId === wf._id}
                                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#E2E8F0] hover:bg-emerald-500/15 hover:text-emerald-300 transition-colors cursor-pointer"
                              >
                                <Play className="w-3.5 h-3.5 text-emerald-400" />
                                <span>
                                  {executingId === wf._id ? "Executing..." : "Run Now"}
                                </span>
                              </button>
                            )}

                            <div className="h-px bg-white/10 my-1" />

                            <button
                              type="button"
                              onClick={() => handleDeleteWorkflow(wf._id)}
                              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-rose-400 hover:bg-rose-500/15 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                              <span>Delete Schedule</span>
                            </button>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination Toolbar */}
          {totalItems > 0 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 sm:px-6 py-3 border-t border-white/10 bg-white/[0.01] text-xs">
              {/* Range Info */}
              <div className="text-[#94A3B8]">
                Showing <span className="font-semibold text-white">{startItem}</span> to{" "}
                <span className="font-semibold text-white">{endItem}</span> of{" "}
                <span className="font-semibold text-white">{totalItems}</span> posts
              </div>

              {/* Controls */}
              <div className="flex items-center gap-3">
                {/* Page Size Selector */}
                <div className="flex items-center gap-1.5 text-[#94A3B8]">
                  <span>Rows:</span>
                  <div className="relative">
                    <select
                      value={pageSize}
                      onChange={(e) => {
                        setPageSize(Number(e.target.value));
                        setCurrentPage(1);
                      }}
                      className="appearance-none bg-white/[0.04] hover:bg-white/[0.07] text-white border border-white/10 rounded-lg px-2 py-1 pr-6 text-xs outline-none cursor-pointer transition-all"
                    >
                      {[5, 10, 20, 50].map((size) => (
                        <option key={size} value={size} className="bg-[#0F172A] text-white">
                          {size}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-3 h-3 text-[#94A3B8] absolute right-1.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>

                {/* Page Navigation */}
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={safePage <= 1}
                    className="p-1.5 rounded-lg border border-white/10 text-[#94A3B8] hover:text-white hover:bg-white/[0.06] disabled:opacity-30 disabled:pointer-events-none transition-all cursor-pointer"
                    title="Previous Page"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>

                  <div className="flex items-center gap-1">
                    {Array.from({ length: totalPages }, (_, i) => i + 1)
                      .filter((page) => {
                        return (
                          page === 1 ||
                          page === totalPages ||
                          Math.abs(page - safePage) <= 1
                        );
                      })
                      .map((page, idx, arr) => {
                        const prev = arr[idx - 1];
                        const showEllipsis = prev && page - prev > 1;

                        return (
                          <div key={page} className="flex items-center gap-1">
                            {showEllipsis && <span className="px-1 text-gray-500">...</span>}
                            <button
                              type="button"
                              onClick={() => setCurrentPage(page)}
                              className={`min-w-[28px] h-7 px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                                safePage === page
                                  ? "bg-cyan-500 text-[#080C14] font-bold shadow-sm shadow-cyan-500/20"
                                  : "text-[#94A3B8] hover:text-white hover:bg-white/[0.06] border border-transparent"
                              }`}
                            >
                              {page}
                            </button>
                          </div>
                        );
                      })}
                  </div>

                  <button
                    type="button"
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={safePage >= totalPages}
                    className="p-1.5 rounded-lg border border-white/10 text-[#94A3B8] hover:text-white hover:bg-white/[0.06] disabled:opacity-30 disabled:pointer-events-none transition-all cursor-pointer"
                    title="Next Page"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}
      </div>

      {toast && <Toast message={toast.message} type={toast.type} />}
    </div>
  );
}
