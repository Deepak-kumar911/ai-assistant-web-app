import React, { useState, useEffect, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useSelector } from "react-redux";
import {
  FiInstagram,
  FiTrendingUp,
  FiMessageSquare,
  FiUsers,
  FiEye,
  FiHeart,
  FiShare2,
  FiClock,
  FiCheckCircle,
  FiZap,
  FiRefreshCw,
  FiCalendar,
  FiAward,
  FiBarChart2,
  FiShield,
  FiArrowRight,
  FiInbox,
  FiExternalLink,
  FiAlertCircle,
} from "react-icons/fi";
import { motion } from "framer-motion";
import {
  getInstagramInsightsApi,
  connectInstagramApi,
} from "../../../api/integration/instagramIntegrationApi";
import {
  getInstagramStatusApi,
  reconnectInstagramApi,
} from "../../../api/integration/platformIntegrationApi";

export default function InstagramOverView() {
  const navigate = useNavigate();
  const { platformId } = useParams();
  const integrationDetails = useSelector((state) => state?.integration?.details);
  const agentDetails = useSelector((state) => state?.ai_agent?.details);

  const [loading, setLoading] = useState(false);
  const [reconnecting, setReconnecting] = useState(false);
  const [accountStatus, setAccountStatus] = useState(null);
  const [insights, setInsights] = useState(null);

  // Fetch account status and insights data
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const platformParam = integrationDetails?._id || platformId || "instagram";

      // Parallel fetch for status and insights
      const [statusRes, insightsRes] = await Promise.allSettled([
        getInstagramStatusApi({ platformId: platformParam }),
        getInstagramInsightsApi(agentDetails?._id || ""),
      ]);

      if (statusRes.status === "fulfilled" && statusRes.value?.data?.success) {
        setAccountStatus(statusRes.value.data.data);
      } else if (statusRes.status === "fulfilled" && statusRes.value?.data) {
        setAccountStatus(statusRes.value.data);
      }

      if (insightsRes.status === "fulfilled" && insightsRes.value?.data?.success) {
        setInsights(insightsRes.value.data.data);
      }
    } catch (err) {
      console.error("[INSTAGRAM OVERVIEW ERROR]", err);
    } finally {
      setLoading(false);
    }
  }, [integrationDetails?._id, platformId, agentDetails?._id]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Handle reconnect or connect
  const handleReconnect = async () => {
    setReconnecting(true);
    try {
      const res = await connectInstagramApi({
        platformId: integrationDetails?._id || platformId,
        agentId: agentDetails?._id,
      });
      if (res?.status === 200 && res?.data?.url) {
        window.location.href = res.data.url;
      }
    } catch (error) {
      console.error("Failed to connect/reconnect Instagram:", error);
    } finally {
      setReconnecting(false);
    }
  };

  // Safe defaults
  const accountInfo = {
    username: accountStatus?.username || accountStatus?.instagramUsername || "deepakdev089",
    accountType: accountStatus?.accountType || "Business Account",
    isConnected: accountStatus?.isConnected !== false,
    tokenExpiresIn: accountStatus?.tokenExpiresInDays ? `${accountStatus.tokenExpiresInDays} days` : "58 days",
  };

  const account = insights?.accountOverview || {
    followersCount: 12450,
    followersGrowthRate: "+4.8%",
    reach: 48200,
    reachGrowthRate: "+12.3%",
    impressions: 112500,
    impressionsGrowthRate: "+15.1%",
    profileViews: 3840,
    profileViewsGrowthRate: "+8.2%",
    engagementRate: "5.4%",
  };

  const automation = insights?.automationImpact || {
    dmsHandled: 428,
    totalConversations: 184,
    leadsCaptured: 37,
    leadsBreakdown: { forms: 24, bookings: 13 },
    responseRate: 99.8,
    averageResponseTimeSec: 1.4,
    timeSavedHours: 18.5,
    activeAutomations: 6,
  };

  const posts = insights?.postAnalytics || {
    totalPosts: 42,
    totalLikes: 14820,
    totalComments: 3120,
    topPerformingPosts: [
      {
        id: "post_1",
        caption: "Supercharge your Instagram workflow with autonomous AI agents! 🚀 Link in bio",
        reach: 8420,
        likes: 1240,
        comments: 318,
        mediaType: "IMAGE",
      },
      {
        id: "post_2",
        caption: "Never miss a lead: automated comment-to-DM triggers running 24/7 ✨",
        reach: 6150,
        likes: 980,
        comments: 245,
        mediaType: "VIDEO",
      },
      {
        id: "post_3",
        caption: "New product drop! Reply 'ACCESS' below to get instant VIP beta links.",
        reach: 5890,
        likes: 870,
        comments: 412,
        mediaType: "CAROUSEL_ALBUM",
      },
    ],
  };

  const targetPlatformId = platformId || "instagram";

  return (
    <div className="w-full min-h-[calc(100vh-4.25rem)] bg-[#080C14] text-[#F8FAFC] p-4 sm:p-6 lg:p-8 space-y-6">
      {/* SECTION 1: HEADER & CONNECTED ACCOUNT CARD */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-2 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-500 via-pink-500 to-violet-600 flex items-center justify-center text-white shadow-lg shadow-pink-500/20 shrink-0">
            <FiInstagram size={24} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                Instagram Overview
              </h1>
              <span className="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Active
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[#94A3B8]">
              Monitor account health, automation engagement, and audience reach in one place
            </p>
          </div>
        </div>

        {/* Refresh & Quick Actions */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={fetchData}
            disabled={loading}
            className="p-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-[#94A3B8] hover:text-white transition-all cursor-pointer"
            title="Refresh overview metrics"
          >
            <FiRefreshCw className={`w-4 h-4 ${loading ? "animate-spin text-pink-400" : ""}`} />
          </button>

          <button
            type="button"
            onClick={() => navigate(`/ai-agent/integration/${targetPlatformId}/instagram/post-scheduler?workflowId=new`)}
            className="px-3.5 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-white font-semibold text-xs rounded-xl transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <FiCalendar className="w-3.5 h-3.5 text-cyan-400" />
            <span>Schedule Post</span>
          </button>

          <button
            type="button"
            onClick={() => navigate(`/ai-agent/integration/${targetPlatformId}/instagram/comments-workflows?workflowId=new`)}
            className="px-3.5 py-2 bg-gradient-to-r from-pink-500 to-violet-500 hover:from-pink-400 hover:to-violet-400 text-white font-bold text-xs rounded-xl transition-all shadow-md shadow-pink-500/20 flex items-center gap-1.5 cursor-pointer"
          >
            <FiZap className="w-3.5 h-3.5" />
            <span>New Automation</span>
          </button>
        </div>
      </div>

      {/* Connected Account Card */}
      <div className="p-5 rounded-2xl bg-[#0F172A]/90 border border-white/10 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="relative">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-pink-500 via-rose-500 to-amber-500 p-0.5">
              <div className="w-full h-full bg-[#080C14] rounded-[14px] flex items-center justify-center text-pink-400 font-bold text-lg">
                @{accountInfo.username.charAt(0).toUpperCase()}
              </div>
            </div>
            <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 border-2 border-[#0F172A]" />
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-white tracking-tight">
                @{accountInfo.username}
              </h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-pink-500/15 text-pink-400 border border-pink-500/30">
                {accountInfo.accountType}
              </span>
            </div>
            <p className="text-xs text-[#94A3B8] mt-0.5 flex items-center gap-2">
              <FiShield className="w-3 h-3 text-emerald-400" />
              <span>Token Active • Valid for next {accountInfo.tokenExpiresIn}</span>
            </p>
          </div>
        </div>

        {/* Reconnect / Sync Button */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleReconnect}
            disabled={reconnecting}
            className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs text-[#E2E8F0] font-semibold transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <FiRefreshCw className={`w-3.5 h-3.5 text-pink-400 ${reconnecting ? "animate-spin" : ""}`} />
            <span>{reconnecting ? "Reconnecting..." : "Reconnect / Reauthorize"}</span>
          </button>
        </div>
      </div>

      {/* SECTION 2: ACCOUNT REACH & GROWTH (4 Cards) */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <FiTrendingUp className="text-pink-400 w-4 h-4" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#94A3B8]">
            Account Reach & Audience Overview
          </h2>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {/* Followers */}
          <div className="p-4 rounded-xl bg-[#0F172A]/80 border border-white/10 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#94A3B8] font-medium">Followers</span>
              <span className="text-xs font-semibold text-emerald-400">{account.followersGrowthRate}</span>
            </div>
            <div className="text-2xl font-black text-white mt-2">
              {Number(account.followersCount).toLocaleString()}
            </div>
            <p className="text-[11px] text-[#64748B] mt-1">Total active followers</p>
          </div>

          {/* Accounts Reached */}
          <div className="p-4 rounded-xl bg-[#0F172A]/80 border border-white/10 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#94A3B8] font-medium">Accounts Reached</span>
              <span className="text-xs font-semibold text-emerald-400">{account.reachGrowthRate}</span>
            </div>
            <div className="text-2xl font-black text-white mt-2">
              {Number(account.reach).toLocaleString()}
            </div>
            <p className="text-[11px] text-[#64748B] mt-1">Unique profiles reached</p>
          </div>

          {/* Impressions */}
          <div className="p-4 rounded-xl bg-[#0F172A]/80 border border-white/10 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#94A3B8] font-medium">Total Impressions</span>
              <span className="text-xs font-semibold text-emerald-400">{account.impressionsGrowthRate}</span>
            </div>
            <div className="text-2xl font-black text-white mt-2">
              {Number(account.impressions) > 1000
                ? `${(Number(account.impressions) / 1000).toFixed(1)}k`
                : account.impressions}
            </div>
            <p className="text-[11px] text-[#64748B] mt-1">Content views across feed</p>
          </div>

          {/* Engagement Rate */}
          <div className="p-4 rounded-xl bg-[#0F172A]/80 border border-white/10 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#94A3B8] font-medium">Avg Engagement Rate</span>
              <span className="text-xs font-semibold text-pink-400">High</span>
            </div>
            <div className="text-2xl font-black text-white mt-2">
              {account.engagementRate}
            </div>
            <p className="text-[11px] text-[#64748B] mt-1">Likes, comments & shares</p>
          </div>
        </div>
      </div>

      {/* SECTION 3: AI AUTOMATION IMPACT & ROI (4 Cards) */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <FiZap className="text-amber-400 w-4 h-4" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#94A3B8]">
            AI Automation Impact & Performance
          </h2>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {/* DMs Handled */}
          <div className="p-4 rounded-xl bg-[#0F172A]/80 border border-pink-500/20 relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#94A3B8] font-medium">DMs Auto-Handled</span>
              <div className="w-7 h-7 rounded-lg bg-pink-500/10 text-pink-400 flex items-center justify-center">
                <FiMessageSquare size={14} />
              </div>
            </div>
            <div className="text-2xl font-black text-white mt-2">{automation.dmsHandled}</div>
            <p className="text-[11px] text-pink-400 mt-1">
              {automation.totalConversations} conversations completed
            </p>
          </div>

          {/* Leads Captured */}
          <div className="p-4 rounded-xl bg-[#0F172A]/80 border border-violet-500/20 relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#94A3B8] font-medium">Leads Captured</span>
              <div className="w-7 h-7 rounded-lg bg-violet-500/10 text-violet-400 flex items-center justify-center">
                <FiAward size={14} />
              </div>
            </div>
            <div className="text-2xl font-black text-violet-400 mt-2">{automation.leadsCaptured}</div>
            <p className="text-[11px] text-[#94A3B8] mt-1">
              {automation.leadsBreakdown?.forms || 0} forms • {automation.leadsBreakdown?.bookings || 0} bookings
            </p>
          </div>

          {/* Response Speed & Rate */}
          <div className="p-4 rounded-xl bg-[#0F172A]/80 border border-cyan-500/20 relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#94A3B8] font-medium">Auto-Response Rate</span>
              <div className="w-7 h-7 rounded-lg bg-cyan-500/10 text-cyan-400 flex items-center justify-center">
                <FiCheckCircle size={14} />
              </div>
            </div>
            <div className="text-2xl font-black text-cyan-400 mt-2">{automation.responseRate}%</div>
            <p className="text-[11px] text-[#94A3B8] mt-1">
              Avg speed: ~{automation.averageResponseTimeSec}s response
            </p>
          </div>

          {/* Operator Time Saved */}
          <div className="p-4 rounded-xl bg-[#0F172A]/80 border border-emerald-500/20 relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#94A3B8] font-medium">Hours Saved</span>
              <div className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
                <FiClock size={14} />
              </div>
            </div>
            <div className="text-2xl font-black text-emerald-400 mt-2">{automation.timeSavedHours}h</div>
            <p className="text-[11px] text-[#94A3B8] mt-1">
              {automation.activeAutomations} active automations
            </p>
          </div>
        </div>
      </div>

      {/* SECTION 4: QUICK ACCESS MODULES */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Post Scheduler Card */}
        <div
          onClick={() => navigate(`/ai-agent/integration/${targetPlatformId}/instagram/post-scheduler`)}
          className="p-5 rounded-2xl bg-[#0F172A]/80 border border-white/10 hover:border-cyan-500/40 transition-all cursor-pointer group flex flex-col justify-between space-y-4"
        >
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 flex items-center justify-center">
              <FiCalendar className="w-5 h-5" />
            </div>
            <FiArrowRight className="w-4 h-4 text-[#64748B] group-hover:text-cyan-400 group-hover:translate-x-1 transition-all" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white group-hover:text-cyan-400 transition-colors">
              Post Scheduler
            </h3>
            <p className="text-xs text-[#94A3B8] mt-1">
              Schedule, preview, and auto-publish Instagram feed posts, reels, and carousels.
            </p>
          </div>
        </div>

        {/* Comment Automations Card */}
        <div
          onClick={() => navigate(`/ai-agent/integration/${targetPlatformId}/instagram/comments-workflows`)}
          className="p-5 rounded-2xl bg-[#0F172A]/80 border border-white/10 hover:border-pink-500/40 transition-all cursor-pointer group flex flex-col justify-between space-y-4"
        >
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-pink-500/10 border border-pink-500/20 text-pink-400 flex items-center justify-center">
              <FiZap className="w-5 h-5" />
            </div>
            <FiArrowRight className="w-4 h-4 text-[#64748B] group-hover:text-pink-400 group-hover:translate-x-1 transition-all" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white group-hover:text-pink-400 transition-colors">
              Comment Automations
            </h3>
            <p className="text-xs text-[#94A3B8] mt-1">
              Listen to keywords, reply instantly to comments, and dispatch automatic DMs.
            </p>
          </div>
        </div>

        {/* Instagram Inbox Card */}
        <div
          onClick={() => navigate(`/ai-agent/integration/${targetPlatformId}/instagram/inbox`)}
          className="p-5 rounded-2xl bg-[#0F172A]/80 border border-white/10 hover:border-violet-500/40 transition-all cursor-pointer group flex flex-col justify-between space-y-4"
        >
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-violet-500/10 border border-violet-500/20 text-violet-400 flex items-center justify-center">
              <FiInbox className="w-5 h-5" />
            </div>
            <FiArrowRight className="w-4 h-4 text-[#64748B] group-hover:text-violet-400 group-hover:translate-x-1 transition-all" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white group-hover:text-violet-400 transition-colors">
              Instagram Direct Inbox
            </h3>
            <p className="text-xs text-[#94A3B8] mt-1">
              Search and manage Instagram DM conversations in a dedicated two-pane inbox.
            </p>
          </div>
        </div>
      </div>

      {/* SECTION 5: TOP PERFORMING MEDIA PREVIEWS */}
      <div className="p-5 rounded-2xl bg-[#0F172A]/80 border border-white/10 shadow-xl space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <FiBarChart2 className="text-pink-400" />
              <span>Recent & Top Performing Media</span>
            </h3>
            <p className="text-xs text-[#94A3B8]">
              Automations active on high-converting Instagram content
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate(`/ai-agent/integration/${targetPlatformId}/instagram/analytics`)}
            className="text-xs text-pink-400 hover:text-pink-300 font-medium flex items-center gap-1 cursor-pointer"
          >
            <span>Full Insights</span>
            <FiArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {posts.topPerformingPosts?.map((post, idx) => (
            <div
              key={post.id || idx}
              className="p-4 rounded-xl bg-[#080C14] border border-white/10 hover:border-white/20 transition-all flex flex-col justify-between space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-pink-400 bg-pink-500/10 border border-pink-500/20 px-2 py-0.5 rounded-md">
                  {post.mediaType || "POST"}
                </span>
                <span className="text-xs text-[#94A3B8] flex items-center gap-1">
                  <FiEye className="w-3.5 h-3.5" />
                  {post.reach?.toLocaleString()} reach
                </span>
              </div>

              <p className="text-xs text-[#E2E8F0] line-clamp-2">
                {post.caption}
              </p>

              <div className="flex items-center justify-between text-xs text-[#94A3B8] border-t border-white/5 pt-2">
                <div className="flex items-center gap-3">
                  <span className="flex items-center gap-1 text-rose-400">
                    <FiHeart className="w-3.5 h-3.5" />
                    {post.likes?.toLocaleString()}
                  </span>
                  <span className="flex items-center gap-1 text-cyan-400">
                    <FiMessageSquare className="w-3.5 h-3.5" />
                    {post.comments?.toLocaleString()}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    navigate(`/ai-agent/integration/${targetPlatformId}/instagram/comments-workflows?workflowId=new`)
                  }
                  className="text-[11px] text-pink-400 hover:underline cursor-pointer"
                >
                  Automate
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
