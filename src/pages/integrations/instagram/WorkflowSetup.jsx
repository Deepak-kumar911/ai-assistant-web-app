// pages/WorkflowSetup.jsx
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useNavigate, useSearchParams, useLocation, useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { ReactFlowProvider, useReactFlow } from 'reactflow';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Save,
  ArrowLeft,
  AlertCircle,
  CheckCircle,
  Zap,
  Shield,
  Loader2,
  MoreVertical,
  Play,
  Trash2,
  Sparkles,
  Pause,
  Check,
  LayoutGrid,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Lock,
  Unlock,
} from 'lucide-react';
import FlowCanvas from '../../../components/workflow/canvas/FlowCanvas';
import WorkflowValidation from '../../../components/workflow/WorkflowValidation';
import { workflowService } from '../../../services/workflowService';
import { validateWorkflow } from '../../../components/workflow/NodeValidator';
import {
  getInstagramPostSchedulerTemplate,
  getInstagramCommentWorkflowTemplate,
} from '../../../components/templates/InstagramTemplate';
import Toast from '../../../components/common/Toast';
import LoadingSpinner from '../../../components/common/LoadingSpinner';

function WorkflowSetupContent({ workflowMode: propWorkflowMode }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { platformId } = useParams();
  const [searchParams] = useSearchParams();
  const rawWorkflowId = searchParams.get('workflowId');
  const isNewWorkflow = rawWorkflowId === 'new';
  const workflowId = isNewWorkflow ? null : rawWorkflowId;

  const { getNodes, getEdges, setNodes: rfSetNodes, setEdges: rfSetEdges, zoomIn, zoomOut, fitView } = useReactFlow();
  const [isLocked, setIsLocked] = useState(false);
  const canvasRef = useRef(null);
  const menuRef = useRef(null);

  const integrationDetail = useSelector((state) => state?.integration?.details);

  const resolvedCredId = useMemo(() => {
    const cred =
      integrationDetail?.credentialId ||
      integrationDetail?.credentailId?._id ||
      integrationDetail?.credentailId ||
      integrationDetail?._id;
    return cred ? cred.toString() : '';
  }, [integrationDetail]);

  const resolvedIgUserId = useMemo(() => {
    return integrationDetail?.igUserId ? integrationDetail.igUserId.toString() : '';
  }, [integrationDetail]);

  // Determine effective workflow mode
  const effectiveMode = useMemo(() => {
    if (propWorkflowMode) return propWorkflowMode;
    const path = location.pathname.toLowerCase();
    if (path.includes('comments-workflows') || path.includes('comment-workflow')) {
      return 'comment-workflow';
    }
    return 'post-scheduler';
  }, [propWorkflowMode, location.pathname]);

  const generateDefaultName = useCallback((mode) => {
    const timeStr = new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
    if (mode === 'comment-workflow') {
      return `Instagram Comment Automation • ${timeStr}`;
    }
    return `Instagram Post Scheduler • ${timeStr}`;
  }, []);

  // Compute template ONCE so both nodes and edges share identical IDs
  const initialTemplate = useMemo(() => {
    return effectiveMode === 'comment-workflow'
      ? getInstagramCommentWorkflowTemplate()
      : getInstagramPostSchedulerTemplate({
        credentialId: resolvedCredId,
        igUserId: resolvedIgUserId,
      });
  }, [effectiveMode, resolvedCredId, resolvedIgUserId]);

  const [workflow, setWorkflow] = useState(null);
  const [workflowName, setWorkflowName] = useState(() =>
    workflowId ? '' : generateDefaultName(effectiveMode)
  );
  const [workflowStatus, setWorkflowStatus] = useState('draft');

  const isCommentMode = effectiveMode === 'comment-workflow';
  const isExecutionLocked =
    workflowStatus === 'running' ||
    workflowStatus === 'completed' ||
    workflowStatus === 'scheduled' ||
    workflowStatus === 'paused' ||
    (isCommentMode && workflowStatus === 'active');

  // Synchronous initialization from the same template object
  const [nodes, setNodes] = useState(() => {
    if (workflowId) return [];
    return initialTemplate.nodes;
  });
  const [edges, setEdges] = useState(() => {
    if (workflowId) return [];
    return initialTemplate.edges;
  });

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [executing, setExecuting] = useState(false);
  const [validation, setValidation] = useState({ isValid: true, errors: [], warnings: [] });
  const [showValidation, setShowValidation] = useState(false);
  const [toast, setToast] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const prevModeRef = useRef(effectiveMode);

  // Close 3-dot menu on outside click
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  // Debounced validation on node/edge structure changes
  useEffect(() => {
    if (nodes && nodes.length > 0) {
      const timer = setTimeout(() => {
        const result = validateWorkflow(nodes, edges, { workflowMode: effectiveMode });
        setValidation(result);
      }, 350);
      return () => clearTimeout(timer);
    }
  }, [nodes?.length, edges, effectiveMode]);

  // Load existing workflow if workflowId is provided
  useEffect(() => {
    if (workflowId) {
      fetchWorkflow();
    } else if (prevModeRef.current !== effectiveMode) {
      prevModeRef.current = effectiveMode;
      initializeTemplate();
    }
  }, [workflowId, effectiveMode]);

  const fetchWorkflow = async () => {
    setLoading(true);
    try {
      const data = await workflowService.getWorkflow(workflowId);
      setWorkflow(data);
      setWorkflowName(data.name || generateDefaultName(effectiveMode));
      const fetchedStatus = data.status || 'draft';
      setWorkflowStatus(fetchedStatus);
      const isLockedStatus = ['running', 'completed', 'scheduled', 'paused'].includes(fetchedStatus);

      const loadedNodes = (data.nodes || []).map((n) => ({
        ...n,
        data: {
          ...(n.data || n.config || {}),
          workflowStatus: fetchedStatus,
          workflowMode: effectiveMode,
          isWorkflowLocked: isLockedStatus && (n.type === 'schedule' || n.type === 'instagram'),
        },
      }));
      const loadedEdges = data.edges || [];
      setNodes(loadedNodes);
      setEdges(loadedEdges);
      rfSetNodes(loadedNodes);
      rfSetEdges(loadedEdges);
      setValidation(validateWorkflow(loadedNodes, loadedEdges, { workflowMode: effectiveMode }));
    } catch (error) {
      showToast('Failed to load workflow', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Keep node configurations synchronized with workflowStatus lock state
  useEffect(() => {
    if (workflowStatus) {
      const isLockedStatus = ['running', 'completed', 'scheduled', 'paused'].includes(workflowStatus);
      rfSetNodes((nds) =>
        (nds || []).map((n) => ({
          ...n,
          data: {
            ...n.data,
            workflowStatus,
            workflowMode: effectiveMode,
            isWorkflowLocked: isLockedStatus && (n.type === 'schedule' || n.type === 'instagram'),
          },
        }))
      );
    }
  }, [workflowStatus, effectiveMode, rfSetNodes]);

  const initializeTemplate = () => {
    const template = initialTemplate;
    setNodes(template.nodes);
    setEdges(template.edges);
    rfSetNodes(template.nodes);
    rfSetEdges(template.edges);
    setWorkflowName(generateDefaultName(effectiveMode));
    setWorkflowStatus('draft');
    setValidation(validateWorkflow(template.nodes, template.edges, { workflowMode: effectiveMode }));
  };

  const showToast = (message, type = 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const handleNodesChange = useCallback((changesOrNewNodes) => {
    if (typeof changesOrNewNodes === 'function') {
      setNodes((current) => changesOrNewNodes(current));
    } else if (Array.isArray(changesOrNewNodes)) {
      setNodes(changesOrNewNodes);
    }
  }, []);

  const handleEdgesChange = useCallback((changesOrNewEdges) => {
    if (typeof changesOrNewEdges === 'function') {
      setEdges((current) => changesOrNewEdges(current));
    } else if (Array.isArray(changesOrNewEdges)) {
      setEdges(changesOrNewEdges);
    }
  }, []);

  const handleValidateClick = () => {
    setMenuOpen(false);
    const liveNodes = getNodes?.()?.length ? getNodes() : nodes;
    const liveEdges = getEdges?.()?.length ? getEdges() : edges;
    const finalValidation = validateWorkflow(liveNodes, liveEdges, { workflowMode: effectiveMode });
    setValidation(finalValidation);
    setShowValidation(true);
  };

  const handleSave = async (targetStatus = workflowStatus) => {
    setMenuOpen(false);
    const liveNodes = getNodes?.()?.length ? getNodes() : nodes;
    const liveEdges = getEdges?.()?.length ? getEdges() : edges;
    const finalValidation = validateWorkflow(liveNodes, liveEdges, { workflowMode: effectiveMode });

    if (!finalValidation.isValid) {
      setValidation(finalValidation);
      setShowValidation(true);
      showToast('Please resolve validation errors before saving', 'error');
      return null;
    }

    setSaving(true);
    try {
      const isCommentMode = effectiveMode === 'comment-workflow';
      const resolvedName = workflowName?.trim() || generateDefaultName(effectiveMode);

      // Extract target post ID if present in nodes (from select-post, instagram publisher, or comment reply)
      const selectPostNode = liveNodes.find(
        (n) => n.type === 'selectPost' || n.type === 'trigger.instagram_post_selection'
      );
      const igNode = liveNodes.find(
        (n) => n.type === 'instagram' || n.type === 'action.instagram_publish_post'
      );
      const commentNode = liveNodes.find(
        (n) => n.type === 'commentReply' || n.type === 'trigger.instagram_comment'
      );

      const extractedPostId =
        selectPostNode?.data?.selectedPostId ||
        selectPostNode?.config?.selectedPostId ||
        igNode?.data?.publishedPostId ||
        commentNode?.data?.selectedPostId ||
        commentNode?.config?.postId ||
        null;

      const workflowData = {
        name: resolvedName,
        nodes: liveNodes,
        edges: liveEdges,
        status: targetStatus,
        type: isCommentMode ? 'instagram-comment' : 'instagram-post',
        workflowPlatform: 'instagram',
        workflowType: isCommentMode ? 'comment-workflow' : 'post-scheduler',
        targetEntityId: extractedPostId,
        updatedAt: new Date().toISOString(),
      };

      let savedResult;
      if (workflowId) {
        savedResult = await workflowService.updateWorkflow(workflowId, workflowData);
        showToast('Workflow saved successfully', 'success');
      } else {
        savedResult = await workflowService.createWorkflow(workflowData);
        showToast('Workflow created successfully', 'success');
        if (savedResult?._id || savedResult?.id) {
          const newId = savedResult._id || savedResult.id;
          const targetPlatformId = platformId || 'instagram';
          const basePath = effectiveMode === 'comment-workflow' ? 'comments-workflows' : 'post-scheduler';
          navigate(
            `/ai-agent/integration/${targetPlatformId}/instagram/${basePath}?workflowId=${newId}`,
            { replace: true }
          );
        }
      }

      setWorkflowStatus(targetStatus);
      return savedResult;
    } catch (error) {
      console.error('[WORKFLOW SAVE ERROR]', error);
      const errorMsg =
        error?.response?.data?.error ||
        error?.response?.data?.message ||
        error?.message ||
        'Failed to save workflow';
      showToast(errorMsg, 'error');
      return null;
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (newStatus) => {
    setMenuOpen(false);
    setWorkflowStatus(newStatus);
    if (workflowId) {
      await handleSave(newStatus);
    }
  };

  // Immediate run / execution
  const handleRunInstant = async () => {
    setMenuOpen(false);
    // Ensure workflow is saved first
    let currentId = workflowId;
    if (!currentId) {
      const created = await handleSave('active');
      currentId = created?._id || created?.id;
      if (!currentId) return;
    }

    setExecuting(true);
    try {
      const res = await workflowService.runWorkflow(currentId);
      showToast('Workflow triggered! Post published / scheduled immediately 🚀', 'success');
      const updatedStatus = res?.data?.status || (res?.instanceStatus === 'waiting' ? 'completed' : 'completed');
      setWorkflowStatus(updatedStatus);
      if (workflowId) {
        fetchWorkflow();
      }
    } catch (err) {
      const errMsg =
        err?.response?.data?.message || err?.message || 'Failed to execute workflow';
      showToast(errMsg, 'error');
    } finally {
      setExecuting(false);
    }
  };

  const handleDeleteWorkflow = async () => {
    setMenuOpen(false);
    if (!workflowId) return;
    if (!window.confirm('Are you sure you want to delete this workflow?')) return;

    try {
      await workflowService.deleteWorkflow(workflowId);
      showToast('Workflow deleted successfully', 'success');
      handleBack();
    } catch (err) {
      showToast('Failed to delete workflow', 'error');
    }
  };

  const handleAutoAlign = (direction = 'LR') => {
    setMenuOpen(false);
    canvasRef.current?.autoLayout(direction);
    showToast(`Nodes aligned (${direction === 'LR' ? 'Horizontal' : 'Vertical'})`, 'info');
  };

  const handleBack = () => {
    const targetPlatformId = platformId || 'instagram';
    const basePath = effectiveMode === 'comment-workflow' ? 'comments-workflows' : 'post-scheduler';
    navigate(`/ai-agent/integration/${targetPlatformId}/instagram/${basePath}`);
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="h-[calc(100vh-4.25rem)] w-full flex flex-col overflow-hidden bg-[#080C14]">
      {/* Sleek, Distraction-Free Header */}
      <div className="bg-[#0F172A]/85 backdrop-blur-xl border-b border-white/10 px-4 sm:px-6 py-2 shrink-0 z-20">
        <div className="flex items-center justify-between gap-3">
          {/* Left: Back & Editable Title */}
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={handleBack}
              className="p-1.5 rounded-lg text-[#94A3B8] hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer shrink-0"
              title="Back to Schedulers List"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2 min-w-0">
              <input
                type="text"
                value={workflowName}
                onChange={(e) => setWorkflowName(e.target.value)}
                placeholder="Workflow Name"
                className="bg-transparent hover:bg-white/[0.04] focus:bg-[#080C14] text-xs sm:text-sm font-bold text-[#F8FAFC] border border-transparent focus:border-cyan-500/70 rounded-lg px-2 py-1 outline-none transition-all w-56 sm:w-80 truncate"
              />

              {/* Status Indicator Chip */}
              <div
                className={`px-2 py-0.5 rounded-full text-[10px] font-semibold tracking-wide uppercase border flex items-center gap-1.5 ${workflowStatus === 'completed'
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                  : workflowStatus === 'running'
                    ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                    : workflowStatus === 'scheduled' || workflowStatus === 'active'
                      ? 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30'
                      : workflowStatus === 'failed'
                        ? 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                        : workflowStatus === 'paused'
                          ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                          : 'bg-slate-500/15 text-slate-300 border-slate-500/30'
                  }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${workflowStatus === 'running'
                    ? 'bg-amber-400 animate-ping'
                    : workflowStatus === 'completed'
                      ? 'bg-emerald-400'
                      : workflowStatus === 'scheduled' || workflowStatus === 'active'
                        ? 'bg-cyan-400 animate-pulse'
                        : workflowStatus === 'failed'
                          ? 'bg-rose-400'
                          : 'bg-slate-400'
                    }`}
                />
                <span>
                  {effectiveMode === 'comment-workflow' && workflowStatus === 'active'
                    ? 'Active (Listening)'
                    : workflowStatus === 'active'
                      ? 'Active / Scheduled'
                      : workflowStatus}
                </span>
              </div>

              {/* Canvas Lock Indicator */}
              {isLocked && (
                <div className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/10 text-amber-300 border border-amber-500/30 flex items-center gap-1">
                  <Lock className="w-3 h-3 text-amber-400" />
                  <span>Locked</span>
                </div>
              )}
            </div>
          </div>

          {/* Right: Quick Run & 3-Dot Options Menu */}
          <div className="flex items-center gap-2 shrink-0 relative" ref={menuRef}>
            {/* Quick Run / Trigger Instant Button (Only available when in draft or failed stage) */}
            {!isExecutionLocked && (
              <button
                type="button"
                onClick={handleRunInstant}
                disabled={executing || saving}
                className="px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-400 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                title="Run and publish instantly"
              >
                {executing ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Play className="w-3.5 h-3.5" />
                )}
                <span className="hidden sm:inline">{executing ? 'Running...' : 'Run Now'}</span>
              </button>
            )}

            {/* Quick Save Button */}
            <button
              type="button"
              onClick={() => handleSave()}
              disabled={saving}
              className="px-3.5 py-1.5 bg-gradient-to-r from-cyan-500 to-cyan-400 hover:from-cyan-400 hover:to-cyan-300 text-[#080C14] rounded-lg text-xs font-bold transition-all shadow-md shadow-cyan-500/20 disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
            >
              {saving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              <span>{saving ? 'Saving...' : 'Save'}</span>
            </button>

            {/* 3-Dot Menu Button */}
            <button
              type="button"
              onClick={() => setMenuOpen(!menuOpen)}
              className="p-1.5 rounded-lg text-[#94A3B8] hover:text-white hover:bg-white/[0.08] border border-white/10 transition-colors cursor-pointer"
              title="Workflow options"
            >
              <MoreVertical className="w-4 h-4" />
            </button>

            {/* 3-Dot Dropdown Menu */}
            <AnimatePresence>
              {menuOpen && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: -4 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: -4 }}
                  className="absolute right-0 top-11 w-56 bg-[#0F172A] border border-white/15 rounded-xl shadow-2xl p-1.5 z-30 space-y-1 text-left"
                >
                  {/* Status Options */}
                  <div className="px-2 py-1 text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider">
                    Flow Status
                  </div>

                  <div className="grid grid-cols-3 gap-1 px-1">
                    <button
                      type="button"
                      onClick={() => handleStatusChange('draft')}
                      className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${workflowStatus === 'draft'
                        ? 'bg-slate-500/20 text-white border border-slate-500/40'
                        : 'text-[#94A3B8] hover:text-white hover:bg-white/[0.04]'
                        }`}
                    >
                      Draft
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStatusChange('active')}
                      className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${workflowStatus === 'active'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : 'text-[#94A3B8] hover:text-white hover:bg-white/[0.04]'
                        }`}
                    >
                      Active
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStatusChange('paused')}
                      className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${workflowStatus === 'paused'
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                        : 'text-[#94A3B8] hover:text-white hover:bg-white/[0.04]'
                        }`}
                    >
                      Paused
                    </button>
                  </div>

                  <div className="h-px bg-white/10 my-1" />

                  {/* Actions */}
                  <button
                    type="button"
                    onClick={() => handleSave()}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#E2E8F0] hover:bg-white/[0.08] hover:text-white transition-colors cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Save Workflow</span>
                  </button>

                  {!isExecutionLocked && (
                    <button
                      type="button"
                      onClick={handleRunInstant}
                      className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#E2E8F0] hover:bg-emerald-500/15 hover:text-emerald-300 transition-colors cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Run Now (Instant)</span>
                    </button>
                  )}

                  <div className="h-px bg-white/10 my-1" />

                  {/* Canvas Controls */}
                  <div className="px-2 py-1 text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider">
                    Canvas Controls
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      zoomIn({ duration: 250 });
                    }}
                    className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#E2E8F0] hover:bg-white/[0.08] hover:text-white transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <ZoomIn className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Zoom In</span>
                    </div>
                    <span className="text-[10px] text-gray-500 font-mono">+</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      zoomOut({ duration: 250 });
                    }}
                    className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#E2E8F0] hover:bg-white/[0.08] hover:text-white transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <ZoomOut className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Zoom Out</span>
                    </div>
                    <span className="text-[10px] text-gray-500 font-mono">-</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      fitView({ padding: 0.2, duration: 300 });
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#E2E8F0] hover:bg-white/[0.08] hover:text-white transition-colors cursor-pointer"
                  >
                    <Maximize2 className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Focus / Fit View</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsLocked(!isLocked);
                      setMenuOpen(false);
                      showToast(isLocked ? "Canvas Unlocked" : "Canvas Locked", "info");
                    }}
                    className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#E2E8F0] hover:bg-white/[0.08] hover:text-white transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      {isLocked ? (
                        <Lock className="w-3.5 h-3.5 text-amber-400" />
                      ) : (
                        <Unlock className="w-3.5 h-3.5 text-cyan-400" />
                      )}
                      <span>{isLocked ? "Unlock Canvas" : "Lock Canvas"}</span>
                    </div>
                    {isLocked && (
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 font-semibold">
                        Locked
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleAutoAlign('LR')}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#E2E8F0] hover:bg-white/[0.08] hover:text-white transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Auto-Align (Horizontal)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleAutoAlign('TB')}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#E2E8F0] hover:bg-white/[0.08] hover:text-white transition-colors cursor-pointer"
                  >
                    <LayoutGrid className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Auto-Align (Vertical)</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleValidateClick}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#E2E8F0] hover:bg-white/[0.08] hover:text-white transition-colors cursor-pointer"
                  >
                    <Shield className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Validate Workflow</span>
                  </button>

                  {workflowId && (
                    <>
                      <div className="h-px bg-white/10 my-1" />
                      <button
                        type="button"
                        onClick={handleDeleteWorkflow}
                        className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-rose-400 hover:bg-rose-500/15 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                        <span>Delete Workflow</span>
                      </button>
                    </>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Main Flow Canvas: Only nodes and connections are displayed */}
      <div className="flex-1 w-full h-full relative overflow-hidden">
        <FlowCanvas
          ref={canvasRef}
          nodes={nodes}
          edges={edges}
          isLocked={isLocked}
          onNodesChange={handleNodesChange}
          onEdgesChange={handleEdgesChange}
        />
      </div>

      {/* Validation Error Popup / Modal */}
      {showValidation && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={() => setShowValidation(false)}
        >
          <div
            className="w-full max-w-lg max-h-[82vh] overflow-y-auto rounded-2xl bg-[#0F172A] border border-white/15 shadow-2xl p-5 text-[#F8FAFC] [&_.validation-modal]:space-y-4 [&_.validation-header]:flex [&_.validation-header]:items-center [&_.validation-header]:justify-between [&_.validation-header]:pb-3 [&_.validation-header]:border-b [&_.validation-header]:border-white/10 [&_.validation-title]:flex [&_.validation-title]:items-center [&_.validation-title]:gap-2.5 [&_.validation-title_h2]:text-base [&_.validation-title_h2]:font-bold [&_.validation-title_h2]:text-white [&_.close-btn]:p-1.5 [&_.close-btn]:rounded-lg [&_.close-btn]:text-[#94A3B8] hover:[&_.close-btn]:text-white hover:[&_.close-btn]:bg-white/10 [&_.close-btn]:cursor-pointer [&_.validation-summary]:flex [&_.validation-summary]:flex-wrap [&_.validation-summary]:gap-2 [&_.summary-badge]:flex [&_.summary-badge]:items-center [&_.summary-badge]:gap-2 [&_.summary-badge]:px-3 [&_.summary-badge]:py-1.5 [&_.summary-badge]:rounded-xl [&_.summary-badge]:text-xs [&_.summary-badge]:font-semibold [&_.summary-badge.success]:bg-emerald-500/15 [&_.summary-badge.success]:text-emerald-300 [&_.summary-badge.error]:bg-rose-500/15 [&_.summary-badge.error]:text-rose-300 [&_.summary-badge.warning]:bg-amber-500/15 [&_.summary-badge.warning]:text-amber-300 [&_.validation-content]:space-y-4 [&_.section-title]:text-xs [&_.section-title]:font-bold [&_.section-title]:uppercase [&_.section-title]:tracking-wider [&_.section-title]:mb-2 [&_.section-title.error]:text-rose-400 [&_.section-title.warning]:text-amber-400 [&_.error-list]:space-y-2 [&_.warning-list]:space-y-2 [&_.validation-item]:flex [&_.validation-item]:items-start [&_.validation-item]:gap-2.5 [&_.validation-item]:p-3 [&_.validation-item]:rounded-xl [&_.validation-item]:border [&_.validation-item.error]:bg-rose-500/10 [&_.validation-item.error]:border-rose-500/25 [&_.validation-item.warning]:bg-amber-500/10 [&_.validation-item.warning]:border-amber-500/25 [&_.item-content]:flex-1 [&_.item-content]:min-w-0 [&_.item-message]:text-xs [&_.item-message]:text-white [&_.item-meta]:flex [&_.item-meta]:items-center [&_.item-meta]:gap-2 [&_.item-meta]:mt-1 [&_.item-meta]:text-[10px] [&_.item-meta]:text-[#94A3B8] [&_.fix-btn]:px-2.5 [&_.fix-btn]:py-1 [&_.fix-btn]:rounded-lg [&_.fix-btn]:bg-white/10 hover:[&_.fix-btn]:bg-white/20 [&_.fix-btn]:text-xs [&_.fix-btn]:font-semibold [&_.fix-btn]:flex [&_.fix-btn]:items-center [&_.fix-btn]:gap-1 [&_.fix-btn]:cursor-pointer [&_.validation-footer]:pt-3 [&_.validation-footer]:border-t [&_.validation-footer]:border-white/10 [&_.validation-footer]:flex [&_.validation-footer]:justify-end [&_.close-validation-btn]:px-4 [&_.close-validation-btn]:py-2 [&_.close-validation-btn]:rounded-xl [&_.close-validation-btn]:bg-cyan-500 hover:[&_.close-validation-btn]:bg-cyan-400 [&_.close-validation-btn]:text-[#080C14] [&_.close-validation-btn]:text-xs [&_.close-validation-btn]:font-bold [&_.close-validation-btn]:cursor-pointer"
            onClick={(e) => e.stopPropagation()}
          >
            <WorkflowValidation
              validation={validation}
              nodes={nodes}
              onClose={() => setShowValidation(false)}
              onFix={() => setShowValidation(false)}
            />
          </div>
        </div>
      )}

      {toast && <Toast message={toast.message} type={toast.type} />}
    </div>
  );
}

export default function WorkflowSetup(props) {
  return (
    <ReactFlowProvider>
      <WorkflowSetupContent {...props} />
    </ReactFlowProvider>
  );
}
