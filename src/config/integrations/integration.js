import {
  FiHome,
  FiPieChart,
  FiSettings,
  FiUsers,
  FiZap,
  FiCalendar,
  FiClock,
  FiBarChart2,
  FiSliders,
  FiMessageSquare,
  FiInbox,
} from "react-icons/fi";
import InstagramOverView from "../../pages/integrations/instagram/OverView";
import WhatsAppOverView from "../../pages/integrations/whatsapp/OverView";
import WebOverView from "../../pages/integrations/web/OverView";
import WebIntegration from "../../components/integration/WebIntegration";
import ChatInbox from "../../pages/inbox/ChatInbox";
import TaskResponseCenter from "../../pages/tasks/TaskResponseCenter";
import InstagramAuth from "../../pages/integrations/instagram/InstagramAuth";
import InstagramPublisher from "../../pages/integrations/instagram/publish/InstagramPublisher";
import PostScheduler from "../../pages/integrations/instagram/PostScheduler";
import CommentWorkflow from "../../pages/integrations/instagram/CommentWorkflow";
import WorkflowSetup from "../../pages/integrations/instagram/WorkflowSetup";
import InstagramInsightsDashboard from "../../pages/integrations/instagram/InstagramInsightsDashboard";
import InstagramInboxTab from "../../pages/integrations/instagram/InstagramInboxTab";

export const integrationConfigs = {
  instagram: {
    name: "Instagram",
    sidebar: [
      { path: "overview", isSidebar: true, label: "Overview", icon: FiHome, iconSize: 18, component: InstagramOverView },
      { path: "post-scheduler", isSidebar: true, label: "Post Scheduler", icon: FiCalendar, iconSize: 18, component: PostScheduler, workflowMode: "post-scheduler" },
      { path: "comments-workflows", isSidebar: true, label: "Comment Workflow", icon: FiZap, iconSize: 18, component: CommentWorkflow, workflowMode: "comment-workflow" },
      { path: "inbox", isSidebar: true, label: "Inbox", icon: FiInbox, iconSize: 18, component: InstagramInboxTab },
      { path: "insights", isSidebar: true, label: "Insights", icon: FiBarChart2, iconSize: 18, component: InstagramInsightsDashboard },

      // Non-sidebar sub-routes and backward-compatible aliases
      { path: "smart-post-scheduler", isSidebar: false, label: "Post Scheduler", component: PostScheduler, workflowMode: "post-scheduler" },
      { path: "scheduled-queue", isSidebar: false, label: "Scheduled Posts Queue", icon: FiClock, iconSize: 18, component: PostScheduler },
      { path: "analytics", isSidebar: false, label: "Insights & Performance", icon: FiBarChart2, iconSize: 18, component: InstagramInsightsDashboard },
      { path: "workflows", isSidebar: false, label: "Comments & Workflows", component: CommentWorkflow, workflowMode: "comment-workflow" },
      { path: "scheduler", isSidebar: false, label: "Post Scheduler", component: PostScheduler, workflowMode: "post-scheduler" },
      { path: "post-scheduler/new", isSidebar: false, label: "Post Setup", component: PostScheduler, workflowMode: "post-scheduler" },
      { path: "post-scheduler/update", isSidebar: false, label: "Post Setup", component: PostScheduler, workflowMode: "post-scheduler" },
      { path: "permissions", isSidebar: false, label: "Permissions", component: InstagramOverView },
      { path: "auth/instagram/callback", isSidebar: false, label: "Auth", component: InstagramAuth },
    ],
  },
  whatsapp: {
    name: "WhatsApp",
    sidebar: [
      { path: "overview", isSidebar: true, label: "Overview", icon: FiHome, iconSize: 20, component: WhatsAppOverView },
      { path: "connect", isSidebar: true, label: "Connect", icon: FiPieChart, iconSize: 20, component: WhatsAppOverView },
      { path: "templates", isSidebar: true, label: "Templates", icon: FiUsers, iconSize: 20, component: WhatsAppOverView },
      { path: "automation", isSidebar: true, label: "Automation", icon: FiSettings, iconSize: 20, component: WhatsAppOverView },
    ],
  },
  website: {
    name: "Website",
    sidebar: [
      { path: "overview", isSidebar: true, label: "Overview", icon: FiHome, iconSize: 18, component: WebOverView },
      { path: "widget", isSidebar: true, label: "Widget Customizer", icon: FiSliders, iconSize: 18, component: WebIntegration },
      { path: "inbox", isSidebar: true, label: "Inbox", icon: FiMessageSquare, iconSize: 18, component: ChatInbox },
      { path: "form-responses", isSidebar: true, label: "Form Responses", icon: FiInbox, iconSize: 18, component: TaskResponseCenter },

      // Non-sidebar sub-routes and backward-compatible aliases
      { path: "connect", isSidebar: false, label: "Widget Customizer", component: WebIntegration },
      { path: "customizer", isSidebar: false, label: "Widget Customizer", component: WebIntegration },
      { path: "chat-inbox", isSidebar: false, label: "Inbox", component: ChatInbox },
      { path: "responses", isSidebar: false, label: "Form Responses", component: TaskResponseCenter },
      { path: "tasks", isSidebar: false, label: "Form Responses", component: TaskResponseCenter },
      { path: "task-responses", isSidebar: false, label: "Form Responses", component: TaskResponseCenter },
    ],
  },
};

