import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useSelector } from "react-redux";
import {
  FiInstagram,
  FiTrendingUp,
  FiMessageSquare,
  FiUsers,
  FiUserPlus,
  FiEye,
  FiHeart,
  FiClock,
  FiCheckCircle,
  FiZap,
  FiRefreshCw,
  FiCalendar,
  FiAward,
  FiBarChart2,
  FiActivity,
  FiShield,
  FiExternalLink,
  FiArrowRight,
  FiInbox,
  FiNavigation,
} from "react-icons/fi";
import { motion } from "framer-motion";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import {
  getInstagramInsightsApi,
  connectInstagramApi,
} from "../../../api/integration/instagramIntegrationApi";

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;

  return (
    <div className="rounded-xl bg-[#080C14]/95 backdrop-blur-md border border-white/15 px-3.5 py-2.5 shadow-2xl text-xs">
      <p className="font-semibold text-white mb-1.5">{label}</p>
      <div className="space-y-1">
        {payload.map((entry) => (
          <div key={entry.dataKey} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-[#94A3B8]">
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}
            </span>
            <span className="font-bold text-white tabular-nums">
              {Number(entry.value ?? 0).toLocaleString()}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function InsightsLoadingSkeleton() {
  return (
    <div className="space-y-6 animate-pulse" aria-busy="true" aria-label="Loading Instagram insights">
      <div className="flex items-center justify-center gap-2.5 py-2 px-4 rounded-xl bg-[#0F172A]/90 border border-pink-500/20 w-fit mx-auto">
        <FiRefreshCw className="w-4 h-4 text-pink-400 animate-spin" />
        <span className="text-xs font-medium text-[#E2E8F0]">
          Loading Instagram insights...
        </span>
      </div>

      <div className="p-5 rounded-2xl bg-[#0F172A]/90 border border-white/10 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-white/10" />
          <div className="space-y-2">
            <div className="h-4 w-40 rounded bg-white/10" />
            <div className="h-3 w-56 rounded bg-white/5" />
          </div>
        </div>
        <div className="h-9 w-44 rounded-xl bg-white/5" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-36 rounded-2xl bg-[#0F172A]/80 border border-white/10 p-5 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-white/10" />
            <div className="h-4 w-32 rounded bg-white/10" />
            <div className="h-3 w-full rounded bg-white/5" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="h-28 rounded-xl bg-[#0F172A]/80 border border-white/10 p-4 space-y-3">
            <div className="h-3 w-20 rounded bg-white/10" />
            <div className="h-7 w-24 rounded bg-white/10" />
            <div className="h-2.5 w-28 rounded bg-white/5" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {[0, 1].map((i) => (
          <div key={i} className="h-72 rounded-2xl bg-[#0F172A]/80 border border-white/10 p-5 space-y-4">
            <div className="h-4 w-48 rounded bg-white/10" />
            <div className="h-52 w-full rounded-xl bg-white/5" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function InstagramInsightsDashboard() {
  const navigate = useNavigate();
  const { platformId } = useParams();
  const integrationDetails = useSelector((state) => state?.integration?.details);
  const agentDetails = useSelector((state) => state?.ai_agent?.details);

  const [insights, setInsights] = useState(null);
  const [timeRange, setTimeRange] = useState("7d");
  const [loading, setLoading] = useState(true);
  const [reconnecting, setReconnecting] = useState(false);

  // Fetch insights from backend scoped to platform's AI agent
  const fetchInsights = useCallback(async () => {
    setLoading(true);
    try {
      const agentId = agentDetails?._id || "";
      const res = await getInstagramInsightsApi(agentId, timeRange);
      if (res.data?.success) {
        setInsights(res.data.data);
      }
    } catch (err) {
      console.error("Error loading Instagram insights:", err);
    } finally {
      setLoading(false);
    }
  }, [timeRange, agentDetails?._id]);

  useEffect(() => {
    fetchInsights();
  }, [fetchInsights]);

  // Handle reconnect or reauthorize
  const handleReconnect = async () => {
    setReconnecting(true);
    try {
      const res = await connectInstagramApi({
        platformId: integrationDetails?._id || platformId || "instagram",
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

  const automation = insights?.automationImpact || {
    dmsHandled: 0,
    totalConversations: 0,
    leadsCaptured: 0,
    leadsBreakdown: { forms: 0, bookings: 0 },
    responseRate: 100,
    averageResponseTimeSec: 1.5,
    timeSavedHours: 0,
    activeAutomations: 0,
  };

  const account = insights?.accountOverview || {
    followersCount: 0,
    followsCount: 0,
    mediaCount: 0,
    followersGrowthRate: "0%",
    reach: 0,
    reachGrowthRate: "0%",
    impressions: 0,
    impressionsGrowthRate: "0%",
    profileViews: 0,
    profileViewsGrowthRate: "0%",
    engagementRate: "0.0%",
    username: "",
    name: "",
    profilePictureUrl: "",
    accountType: "Business Account",
    isConnected: false,
    tokenExpiresInDays: null,
  };

  const posts = insights?.postAnalytics || {
    totalPosts: 0,
    totalLikes: 0,
    totalComments: 0,
    topPerformingPosts: [],
  };

  const timeseries = insights?.timeseries || {
    reachTrend: [],
    automationTrend: [],
  };

  const topPosts = useMemo(() => {
    const list = posts.topPerformingPosts || [];
    const getEngagement = (post) =>
      (post.likeCount ?? post.likes ?? 0) + (post.commentCount ?? post.comments ?? 0);
    return [...list].sort((a, b) => getEngagement(b) - getEngagement(a)).slice(0, 6);
  }, [posts.topPerformingPosts]);

  const targetPlatformId = platformId || "instagram";
  const displayUsername = account.username || "instagram_user";
  const profileUrl = `https://www.instagram.com/${displayUsername}/`;

  // Format token expiry label
  const tokenExpiryText = account.isConnected
    ? account.tokenExpiresInDays !== null && account.tokenExpiresInDays !== undefined
      ? account.tokenExpiresInDays <= 0
        ? "Access token expired — please reconnect"
        : `Access token valid for next ${account.tokenExpiresInDays} day${account.tokenExpiresInDays === 1 ? "" : "s"}`
      : "Connected • Token active"
    : "Not Connected";

  return (
    <div className="w-full min-h-[calc(100vh-4.25rem)] bg-[#080C14] text-[#F8FAFC] p-4 sm:p-6 lg:p-8 space-y-6">
      {/* SECTION 1: HEADER & FILTER CONTROLS */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-2 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-500 via-pink-500 to-violet-600 flex items-center justify-center text-white shadow-lg shadow-pink-500/20 shrink-0">
            <FiInstagram size={24} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                Instagram Overview & Insights
              </h1>
              {account.isConnected && (
                <span className="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Connected
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-[#94A3B8]">
              Live performance overview, audience reach, content engagement, and automated assistant results
            </p>
          </div>
        </div>

        {/* Filter Controls */}
        <div className="flex items-center gap-2.5 self-start md:self-auto">
          {loading && insights && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-pink-500/10 border border-pink-500/20 text-[11px] font-medium text-pink-300">
              <span className="w-1.5 h-1.5 rounded-full bg-pink-400 animate-ping" />
              Updating...
            </span>
          )}

          {/* Time Range Filter (Default: Last 7 Days) */}
          <div className="flex items-center gap-1.5 bg-[#0F172A] border border-white/10 rounded-xl px-2.5 py-1.5">
            <FiCalendar className="w-3.5 h-3.5 text-gray-400" />
            <select
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value)}
              className="bg-transparent border-none text-xs text-gray-200 focus:outline-none cursor-pointer pr-1"
            >
              <option value="today" className="bg-[#0F172A] text-white">Today</option>
              <option value="yesterday" className="bg-[#0F172A] text-white">Yesterday</option>
              <option value="7d" className="bg-[#0F172A] text-white">Last 7 Days (Default)</option>
              <option value="30d" className="bg-[#0F172A] text-white">Last 30 Days</option>
              <option value="90d" className="bg-[#0F172A] text-white">Last 90 Days</option>
            </select>
          </div>

          {/* Refresh Button */}
          <button
            onClick={fetchInsights}
            disabled={loading}
            className="p-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-gray-300 text-xs font-medium border border-white/10 transition-colors cursor-pointer"
            title="Refresh live metrics"
          >
            <FiRefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-pink-400" : ""}`} />
          </button>
        </div>
      </div>

      {loading && !insights ? (
        <InsightsLoadingSkeleton />
      ) : (
        <div className={`space-y-6 transition-opacity duration-200 ${loading ? "opacity-75" : "opacity-100"}`}>
      {/* SECTION 2: CONNECTED ACCOUNT CARD */}
      <div className="p-5 rounded-2xl bg-[#0F172A]/90 border border-white/10 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {/* Profile Image / Avatar with external link */}
          <a
            href={profileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="relative block group cursor-pointer shrink-0"
            title={`Open @${displayUsername} on Instagram`}
          >
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-pink-500 via-rose-500 to-amber-500 p-0.5 transition-transform group-hover:scale-105 shadow-md shadow-pink-500/10">
              {account.profilePictureUrl ? (
                <img
                  src={account.profilePictureUrl}
                  alt={displayUsername}
                  className="w-full h-full object-cover rounded-[14px]"
                />
              ) : (
                <div className="w-full h-full bg-[#080C14] rounded-[14px] flex items-center justify-center text-pink-400 font-bold text-lg">
                  {(account.name || displayUsername).charAt(0).toUpperCase()}
                </div>
              )}
            </div>
            {account.isConnected && (
              <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 border-2 border-[#0F172A]" />
            )}
          </a>

          <div>
            <div className="flex items-center gap-2">
              <a
                href={profileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-base font-bold text-white hover:text-pink-400 transition-colors flex items-center gap-1.5 group"
              >
                <span>@{displayUsername}</span>
                <FiExternalLink className="w-3.5 h-3.5 text-[#94A3B8] group-hover:text-pink-400 transition-colors" />
              </a>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-pink-500/15 text-pink-400 border border-pink-500/30">
                {account.accountType || "Business Account"}
              </span>
            </div>
            <p className="text-xs text-[#94A3B8] mt-1 flex items-center gap-2">
              <FiShield className={`w-3.5 h-3.5 ${account.tokenExpiresInDays && account.tokenExpiresInDays <= 7 ? "text-amber-400" : "text-emerald-400"}`} />
              <span>
                {account.name ? `${account.name} • ` : ""}
                {tokenExpiryText}
              </span>
            </p>
          </div>
        </div>

        {/* Reconnect / Reauthorize Action */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleReconnect}
            disabled={reconnecting}
            className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs text-[#E2E8F0] font-semibold transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <FiRefreshCw className={`w-3.5 h-3.5 text-pink-400 ${reconnecting ? "animate-spin" : ""}`} />
            <span>{reconnecting ? "Reconnecting..." : "Reconnect / Switch Account"}</span>
          </button>
        </div>
      </div>

      {/* SECTION 3: QUICK ACCESS / FEATURE HUB (Dedicated Section) */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <FiNavigation className="text-cyan-400 w-4 h-4" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#94A3B8]">
            Quick Access & Management
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Card 1: Post Scheduler */}
          <div
            onClick={() => navigate(`/ai-agent/integration/${targetPlatformId}/instagram/post-scheduler`)}
            className="p-5 rounded-2xl bg-gradient-to-b from-[#0F172A] to-[#0A101D] border border-cyan-500/20 hover:border-cyan-500/50 hover:bg-[#0F172A] transition-all cursor-pointer group shadow-lg flex flex-col justify-between space-y-4"
          >
            <div className="flex items-start justify-between">
              <div className="w-10 h-10 rounded-xl bg-cyan-500/15 text-cyan-400 flex items-center justify-center border border-cyan-500/30 group-hover:scale-105 transition-transform">
                <FiCalendar size={20} />
              </div>
              <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                Publishing
              </span>
            </div>
            <div>
              <h3 className="text-base font-bold text-white group-hover:text-cyan-300 transition-colors">
                Post Scheduler
              </h3>
              <p className="text-xs text-[#94A3B8] mt-1 line-clamp-2 leading-relaxed">
                Create, plan, and automatically publish posts, carousels, and reels to your Instagram feed.
              </p>
            </div>
            <div className="pt-2 border-t border-white/5 flex items-center justify-between text-xs font-semibold text-cyan-400 group-hover:text-cyan-300">
              <span>Open Scheduler</span>
              <FiArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </div>

          {/* Card 2: Comment Automations */}
          <div
            onClick={() => navigate(`/ai-agent/integration/${targetPlatformId}/instagram/comments-workflows`)}
            className="p-5 rounded-2xl bg-gradient-to-b from-[#0F172A] to-[#0A101D] border border-pink-500/20 hover:border-pink-500/50 hover:bg-[#0F172A] transition-all cursor-pointer group shadow-lg flex flex-col justify-between space-y-4"
          >
            <div className="flex items-start justify-between">
              <div className="w-10 h-10 rounded-xl bg-pink-500/15 text-pink-400 flex items-center justify-center border border-pink-500/30 group-hover:scale-105 transition-transform">
                <FiZap size={20} />
              </div>
              <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-pink-500/10 text-pink-400 border border-pink-500/20">
                Auto-Replies
              </span>
            </div>
            <div>
              <h3 className="text-base font-bold text-white group-hover:text-pink-300 transition-colors">
                Comment Automations
              </h3>
              <p className="text-xs text-[#94A3B8] mt-1 line-clamp-2 leading-relaxed">
                Set up instant AI auto-replies to comments and trigger automated DM outreach workflows.
              </p>
            </div>
            <div className="pt-2 border-t border-white/5 flex items-center justify-between text-xs font-semibold text-pink-400 group-hover:text-pink-300">
              <span>Manage Workflows</span>
              <FiArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </div>

          {/* Card 3: Instagram Direct Inbox */}
          <div
            onClick={() => navigate(`/ai-agent/integration/${targetPlatformId}/instagram/inbox`)}
            className="p-5 rounded-2xl bg-gradient-to-b from-[#0F172A] to-[#0A101D] border border-violet-500/20 hover:border-violet-500/50 hover:bg-[#0F172A] transition-all cursor-pointer group shadow-lg flex flex-col justify-between space-y-4"
          >
            <div className="flex items-start justify-between">
              <div className="w-10 h-10 rounded-xl bg-violet-500/15 text-violet-400 flex items-center justify-center border border-violet-500/30 group-hover:scale-105 transition-transform">
                <FiInbox size={20} />
              </div>
              <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-violet-500/10 text-violet-400 border border-violet-500/20">
                Direct Chat
              </span>
            </div>
            <div>
              <h3 className="text-base font-bold text-white group-hover:text-violet-300 transition-colors">
                Instagram Direct Inbox
              </h3>
              <p className="text-xs text-[#94A3B8] mt-1 line-clamp-2 leading-relaxed">
                View, search, and manage customer chats and incoming direct messages in one convenient place.
              </p>
            </div>
            <div className="pt-2 border-t border-white/5 flex items-center justify-between text-xs font-semibold text-violet-400 group-hover:text-violet-300">
              <span>Open Inbox</span>
              <FiArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 4: AUDIENCE & REACH METRICS (5 Cards) */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <FiTrendingUp className="text-pink-400 w-4 h-4" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#94A3B8]">
            Audience & Growth Metrics
          </h2>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
          {/* Followers */}
          <div className="p-4 rounded-xl bg-[#0F172A]/80 border border-white/10 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#94A3B8] font-medium">Followers</span>
              <div className="w-7 h-7 rounded-lg bg-pink-500/10 text-pink-400 flex items-center justify-center">
                <FiUsers size={14} />
              </div>
            </div>
            <div className="text-2xl font-black text-white mt-2">
              {Number(account.followersCount || 0).toLocaleString()}
            </div>
            <p className="text-[11px] text-[#64748B] mt-1">Total account followers</p>
          </div>

          {/* Following Card */}
          <div className="p-4 rounded-xl bg-[#0F172A]/80 border border-white/10 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#94A3B8] font-medium">Following</span>
              <div className="w-7 h-7 rounded-lg bg-violet-500/10 text-violet-400 flex items-center justify-center">
                <FiUserPlus size={14} />
              </div>
            </div>
            <div className="text-2xl font-black text-white mt-2">
              {Number(account.followsCount || 0).toLocaleString()}
            </div>
            <p className="text-[11px] text-[#64748B] mt-1">Accounts you follow</p>
          </div>

          {/* Accounts Reached */}
          <div className="p-4 rounded-xl bg-[#0F172A]/80 border border-white/10 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#94A3B8] font-medium">People Reached</span>
              <div className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
                <FiTrendingUp size={14} />
              </div>
            </div>
            <div className="text-2xl font-black text-white mt-2">
              {Number(account.reach || 0).toLocaleString()}
            </div>
            <p className="text-[11px] text-[#64748B] mt-1">Unique accounts that viewed content</p>
          </div>

          {/* Total Impressions / Views */}
          <div className="p-4 rounded-xl bg-[#0F172A]/80 border border-white/10 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#94A3B8] font-medium">Content Impressions</span>
              <div className="w-7 h-7 rounded-lg bg-cyan-500/10 text-cyan-400 flex items-center justify-center">
                <FiEye size={14} />
              </div>
            </div>
            <div className="text-2xl font-black text-white mt-2">
              {Number(account.impressions || 0) > 1000
                ? `${(Number(account.impressions) / 1000).toFixed(1)}k`
                : Number(account.impressions || 0).toLocaleString()}
            </div>
            <p className="text-[11px] text-[#64748B] mt-1">Total views across posts & reels</p>
          </div>

          {/* Avg Engagement Rate */}
          <div className="p-4 rounded-xl bg-[#0F172A]/80 border border-white/10 flex flex-col justify-between col-span-2 sm:col-span-1">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#94A3B8] font-medium">Engagement Rate</span>
              <div className="w-7 h-7 rounded-lg bg-amber-500/10 text-amber-400 flex items-center justify-center">
                <FiAward size={14} />
              </div>
            </div>
            <div className="text-2xl font-black text-pink-400 mt-2">
              {account.engagementRate || "0.0%"}
            </div>
            <p className="text-[11px] text-[#64748B] mt-1">Interactions compared to followers</p>
          </div>
        </div>
      </div>

      {/* SECTION 5: AUTOMATED ASSISTANT ACTIVITY (4 Cards) */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <FiZap className="text-amber-400 w-4 h-4" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#94A3B8]">
            Automated Assistant Activity
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Direct Messages Handled */}
          <motion.div
            whileHover={{ y: -2 }}
            className="p-5 rounded-2xl bg-[#0F172A]/80 border border-pink-500/20 shadow-xl relative overflow-hidden group"
          >
            <div className="absolute top-0 right-0 w-28 h-28 bg-pink-500/10 rounded-full blur-2xl group-hover:bg-pink-500/20 transition-all" />
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                Direct Messages Handled
              </span>
              <div className="w-8 h-8 rounded-lg bg-pink-500/10 text-pink-400 flex items-center justify-center">
                <FiMessageSquare size={16} />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-bold text-white">{automation.dmsHandled}</span>
              <span className="text-xs text-pink-400 font-medium">automated turns</span>
            </div>
            <div className="mt-2 text-xs text-gray-400 flex items-center justify-between">
              <span>Conversations: {automation.totalConversations}</span>
              <span className="text-emerald-400 font-medium">100% active</span>
            </div>
          </motion.div>

          {/* Leads Captured */}
          <motion.div
            whileHover={{ y: -2 }}
            className="p-5 rounded-2xl bg-[#0F172A]/80 border border-violet-500/20 shadow-xl relative overflow-hidden group"
          >
            <div className="absolute top-0 right-0 w-28 h-28 bg-violet-500/10 rounded-full blur-2xl group-hover:bg-violet-500/20 transition-all" />
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                Leads & Signups Captured
              </span>
              <div className="w-8 h-8 rounded-lg bg-violet-500/10 text-violet-400 flex items-center justify-center">
                <FiAward size={16} />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-bold text-violet-400">{automation.leadsCaptured}</span>
              <span className="text-xs text-gray-400">verified</span>
            </div>
            <div className="mt-2 text-xs text-gray-400 flex items-center gap-3">
              <span>Forms: {automation.leadsBreakdown?.forms || 0}</span>
              <span>•</span>
              <span>Bookings: {automation.leadsBreakdown?.bookings || 0}</span>
            </div>
          </motion.div>

          {/* Response Speed & Rate */}
          <motion.div
            whileHover={{ y: -2 }}
            className="p-5 rounded-2xl bg-[#0F172A]/80 border border-cyan-500/20 shadow-xl relative overflow-hidden group"
          >
            <div className="absolute top-0 right-0 w-28 h-28 bg-cyan-500/10 rounded-full blur-2xl group-hover:bg-cyan-500/20 transition-all" />
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                Response Rate & Speed
              </span>
              <div className="w-8 h-8 rounded-lg bg-cyan-500/10 text-cyan-400 flex items-center justify-center">
                <FiCheckCircle size={16} />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-bold text-cyan-400">{automation.responseRate}%</span>
              <span className="text-xs text-gray-400 font-medium">response rate</span>
            </div>
            <div className="mt-2 text-xs text-gray-400 flex items-center justify-between">
              <span>Avg Speed: ~{automation.averageResponseTimeSec}s</span>
              <span className="text-cyan-400 font-medium">24/7 online</span>
            </div>
          </motion.div>

          {/* Time & Effort Saved */}
          <motion.div
            whileHover={{ y: -2 }}
            className="p-5 rounded-2xl bg-[#0F172A]/80 border border-emerald-500/20 shadow-xl relative overflow-hidden group"
          >
            <div className="absolute top-0 right-0 w-28 h-28 bg-emerald-500/10 rounded-full blur-2xl group-hover:bg-emerald-500/20 transition-all" />
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                Time & Effort Saved
              </span>
              <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
                <FiClock size={16} />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-bold text-emerald-400">{automation.timeSavedHours}h</span>
              <span className="text-xs text-gray-400 font-medium">saved</span>
            </div>
            <div className="mt-2 text-xs text-gray-400 flex items-center justify-between">
              <span>Active Workflows: {automation.activeAutomations}</span>
              <span className="text-emerald-400 font-medium">Time saving</span>
            </div>
          </motion.div>
        </div>
      </div>

      {/* SECTION 6: PERFORMANCE TRENDS & CHARTS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Reach Trend */}
        <div className="p-5 rounded-2xl bg-[#0F172A]/80 border border-white/10 shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <FiBarChart2 className="text-pink-400" />
                <span>Audience Reach Over Time</span>
              </h3>
              <p className="text-xs text-gray-400">Daily unique accounts seeing your posts and stories</p>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <span className="flex items-center gap-1 text-pink-400 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-pink-500" /> People Reached
              </span>
            </div>
          </div>

          <div className="h-60 w-full">
            {timeseries.reachTrend?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={timeseries.reachTrend}
                  margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="igReachGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#EC4899" stopOpacity={0.45} />
                      <stop offset="95%" stopColor="#EC4899" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="rgba(255,255,255,0.06)"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="date"
                    stroke="#64748B"
                    tick={{ fill: "#94A3B8", fontSize: 11 }}
                    tickLine={false}
                    axisLine={{ stroke: "rgba(255,255,255,0.08)" }}
                  />
                  <YAxis
                    stroke="#64748B"
                    tick={{ fill: "#94A3B8", fontSize: 11 }}
                    tickLine={false}
                    axisLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip content={<ChartTooltip />} />
                  <Legend
                    wrapperStyle={{ fontSize: "12px", color: "#94A3B8", paddingTop: "8px" }}
                  />
                  <Area
                    type="monotone"
                    dataKey="reach"
                    name="People Reached"
                    stroke="#EC4899"
                    strokeWidth={2.5}
                    fill="url(#igReachGradient)"
                    activeDot={{ r: 5, fill: "#EC4899", stroke: "#0F172A", strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-gray-500 border border-white/5 rounded-xl bg-white/[0.01]">
                No reach trend data for this range
              </div>
            )}
          </div>
        </div>

        {/* Automation Trend */}
        <div className="p-5 rounded-2xl bg-[#0F172A]/80 border border-white/10 shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <FiActivity className="text-cyan-400" />
                <span>Automated Activity Over Time</span>
              </h3>
              <p className="text-xs text-gray-400">Direct message conversations and leads captured</p>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <span className="flex items-center gap-1 text-cyan-400 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-cyan-500" /> DMs
              </span>
              <span className="flex items-center gap-1 text-emerald-400 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Leads
              </span>
            </div>
          </div>

          <div className="h-60 w-full">
            {timeseries.automationTrend?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={timeseries.automationTrend}
                  margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="igDmsGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#22D3EE" stopOpacity={0.95} />
                      <stop offset="100%" stopColor="#0891B2" stopOpacity={0.75} />
                    </linearGradient>
                    <linearGradient id="igLeadsGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#34D399" stopOpacity={0.95} />
                      <stop offset="100%" stopColor="#059669" stopOpacity={0.75} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="rgba(255,255,255,0.06)"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="date"
                    stroke="#64748B"
                    tick={{ fill: "#94A3B8", fontSize: 11 }}
                    tickLine={false}
                    axisLine={{ stroke: "rgba(255,255,255,0.08)" }}
                  />
                  <YAxis
                    stroke="#64748B"
                    tick={{ fill: "#94A3B8", fontSize: 11 }}
                    tickLine={false}
                    axisLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip
                    content={<ChartTooltip />}
                    cursor={{ fill: "rgba(255,255,255,0.04)" }}
                  />
                  <Legend
                    wrapperStyle={{ fontSize: "12px", color: "#94A3B8", paddingTop: "8px" }}
                  />
                  <Bar
                    dataKey="dms"
                    name="DMs"
                    fill="url(#igDmsGradient)"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={28}
                  />
                  <Bar
                    dataKey="leads"
                    name="Leads"
                    fill="url(#igLeadsGradient)"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={28}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-gray-500 border border-white/5 rounded-xl bg-white/[0.01]">
                No automated activity data for this range
              </div>
            )}
          </div>
        </div>
      </div>

      {/* SECTION 7: TOP CONTENT & RECENT POSTS (Click to Open Permalink) */}
      <div className="p-5 rounded-2xl bg-[#0F172A]/80 border border-white/10 shadow-xl space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FiAward className="text-amber-400 w-4 h-4" />
            <h3 className="text-sm font-bold text-white">Top Content</h3>
          </div>
          <span className="text-xs text-gray-400">
            Showing top {topPosts.length} of {posts.totalPosts} posts
          </span>
        </div>

        {topPosts.length === 0 ? (
          <div className="py-12 flex flex-col items-center justify-center text-center px-4 bg-white/[0.01] rounded-xl border border-white/5">
            <FiAward className="w-8 h-8 text-gray-500 mb-2" />
            <p className="text-sm font-semibold text-gray-300">No Posts Found</p>
            <p className="text-xs text-gray-500 max-w-sm mt-1">
              Posts published or synced from Instagram will appear here with live engagement metrics. Click any post to view it on Instagram.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {topPosts.map((post) => {
              const likeCount = post.likeCount ?? post.likes ?? 0;
              const commentCount = post.commentCount ?? post.comments ?? 0;

              return (
                <div
                  key={post.id}
                  onClick={() => post.permalink && window.open(post.permalink, "_blank", "noopener,noreferrer")}
                  className="p-4 rounded-xl bg-white/[0.02] border border-white/5 hover:border-pink-500/40 hover:bg-white/[0.04] transition-all flex flex-col justify-between space-y-3 cursor-pointer group"
                  title="Click to view post on Instagram"
                >
                  <div className="flex items-start gap-3">
                    {/* Media Thumbnail */}
                    <div className="w-16 h-16 rounded-lg overflow-hidden bg-white/5 shrink-0 relative">
                      {post.mediaUrl ? (
                        <img
                          src={post.mediaUrl}
                          alt="Post thumbnail"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-600 bg-white/[0.02]">
                          <FiInstagram size={20} />
                        </div>
                      )}
                    </div>

                    {/* Header: Media Type & External Link */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-pink-400 bg-pink-500/10 border border-pink-500/20 px-2 py-0.5 rounded-md">
                          {post.mediaType || "POST"}
                        </span>
                        <FiExternalLink className="w-3.5 h-3.5 text-gray-500 group-hover:text-pink-400 transition-colors" />
                      </div>
                      <p className="text-xs text-gray-200 line-clamp-2 mt-1.5 leading-relaxed">
                        {post.caption || "No caption"}
                      </p>
                    </div>
                  </div>

                  {/* Footer: Likes, Comments, Engagement Rate & Automate action */}
                  <div className="flex items-center justify-between pt-2 border-t border-white/5 text-xs text-gray-400">
                    <div className="flex items-center gap-3">
                      <span className="flex items-center gap-1 text-rose-400 font-medium">
                        <FiHeart size={12} /> {likeCount}
                      </span>
                      <span className="flex items-center gap-1 text-cyan-400 font-medium">
                        <FiMessageSquare size={12} /> {commentCount}
                      </span>
                    </div>

                    <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                      <span className="px-2 py-0.5 rounded bg-pink-500/10 text-pink-400 border border-pink-500/20 text-[10px] font-semibold">
                        {post.engagementRate || "0.0%"}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          navigate(`/ai-agent/integration/${targetPlatformId}/instagram/comments-workflows?workflowId=new`)
                        }
                        className="text-[11px] text-pink-400 hover:text-pink-300 font-medium hover:underline cursor-pointer"
                      >
                        Create Auto-Reply
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
        </div>
      )}
    </div>
  );
}
