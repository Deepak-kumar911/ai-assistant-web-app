// components/workflow/NodeValidator.js
import { format } from 'date-fns';

export const validateNode = (node, options = {}) => {
    const errors = [];
    const warnings = [];
    const workflowMode = typeof options === 'string' ? options : options?.workflowMode;

    switch (node.type) {
        case 'schedule': {
            const scheduleType = node.data.scheduleType || 'future';
            const skipPastDateValidation =
                Boolean(node.data?.isWorkflowLocked) ||
                ['completed', 'running', 'paused', 'scheduled'].includes(node.data?.workflowStatus) ||
                workflowMode === 'comment-workflow' ||
                node.data?.workflowMode === 'comment-workflow';

            if (scheduleType === 'future') {
                const dateVal = node.data.scheduledDate || node.data.date;
                const timeVal = node.data.scheduledTime || node.data.time;
                if (!dateVal) {
                    errors.push({ nodeId: node.id, field: 'scheduledDate', message: 'Schedule date is required' });
                }
                if (!timeVal) {
                    errors.push({ nodeId: node.id, field: 'scheduledTime', message: 'Schedule time is required' });
                }
                if (dateVal && !skipPastDateValidation) {
                    const todayStr = format(new Date(), 'yyyy-MM-dd');
                    if (dateVal < todayStr) {
                        errors.push({ nodeId: node.id, field: 'scheduledDate', message: 'Schedule date cannot be in the past' });
                    } else if (dateVal === todayStr && timeVal) {
                        const [hours, minutes] = timeVal.split(':').map(Number);
                        const scheduledDateTime = new Date();
                        scheduledDateTime.setHours(hours, minutes, 0, 0);
                        if (scheduledDateTime.getTime() < Date.now() + 4 * 60 * 1000) {
                            errors.push({ nodeId: node.id, field: 'scheduledTime', message: 'Schedule time for today must be at least 5 minutes in the future' });
                        }
                    }
                }
            }
            break;
        }

        case 'instagram':
            if (!node.data.credentialId && !node.data.platformIntegrationId && !node.data.igUserId) {
                warnings.push({ nodeId: node.id, field: 'credentialId', message: 'Instagram account connection will be auto-resolved from active integration' });
            }
            if (!node.data.postType) {
                errors.push({ nodeId: node.id, field: 'postType', message: 'Post type is required' });
            }
            if (!node.data.media || node.data.media.length === 0) {
                errors.push({ nodeId: node.id, field: 'media', message: 'At least one media file is required' });
            }
            if (node.data.postType === 'carousel' && node.data.media && node.data.media.length < 2) {
                errors.push({ nodeId: node.id, field: 'media', message: 'Carousel requires at least 2 media files' });
            }
            if (node.data.postType === 'reel') {
                const hasVideo = node.data.media?.some(m => m.type === 'video');
                if (!hasVideo) {
                    errors.push({ nodeId: node.id, field: 'media', message: 'Reel requires a video file' });
                }
            }
            if (!node.data.caption || node.data.caption.trim() === '') {
                warnings.push({ nodeId: node.id, field: 'caption', message: 'Caption is empty (recommended)' });
            }
            break;

        case 'commentReply':
            if (!node.data.mode) {
                errors.push({ nodeId: node.id, field: 'mode', message: 'Reply mode is required' });
            }
            if (node.data.mode === 'keyword') {
                const hasKeywords =
                    (Array.isArray(node.data.keywords) && node.data.keywords.length > 0) ||
                    (typeof node.data.keyword === 'string' && node.data.keyword.trim() !== '');
                if (!hasKeywords) {
                    errors.push({ nodeId: node.id, field: 'keywords', message: 'At least one trigger keyword is required' });
                }
                if (!node.data.reply || node.data.reply.trim() === '') {
                    errors.push({ nodeId: node.id, field: 'reply', message: 'Reply message is required' });
                }
            } else if (node.data.mode === 'ai') {
                if (!node.data.prompt || node.data.prompt.trim() === '') {
                    errors.push({ nodeId: node.id, field: 'prompt', message: 'AI prompt is required' });
                }
            }
            break;

        case 'dm':
            if (!node.data.dmType) {
                errors.push({ nodeId: node.id, field: 'dmType', message: 'DM type is required' });
            }
            if (node.data.dmType === 'text') {
                if (!node.data.text || node.data.text.trim() === '') {
                    errors.push({ nodeId: node.id, field: 'text', message: 'Message text is required' });
                }
            } else if (node.data.dmType === 'template') {
                if (!node.data.templateName || node.data.templateName.trim() === '') {
                    errors.push({ nodeId: node.id, field: 'templateName', message: 'Template name is required' });
                }
            }
            break;

        case 'selectInstagramPost':
            if (!node.data?.postId) {
                warnings.push({ nodeId: node.id, field: 'postId', message: 'Select an Instagram post or enter a Post ID to monitor comments' });
            }
            break;
    }

    return { errors, warnings };
};

export const validateWorkflow = (nodes, edges, options = {}) => {
    const errors = [];
    const warnings = [];
    const nodeErrors = new Map();
    const nodeWarnings = new Map();

    // Validate each node
    nodes.forEach(node => {
        const validation = validateNode(node, options);
        if (validation.errors.length > 0) {
            nodeErrors.set(node.id, validation.errors);
            errors.push(...validation.errors);
        }
        if (validation.warnings.length > 0) {
            nodeWarnings.set(node.id, validation.warnings);
            warnings.push(...validation.warnings);
        }
    });

    // Check for disconnected nodes
    const connectedNodes = new Set();
    if (Array.isArray(edges)) {
        edges.forEach(edge => {
            const s = edge?.source || edge?.from;
            const t = edge?.target || edge?.to;
            if (s) connectedNodes.add(String(s));
            if (t) connectedNodes.add(String(t));
        });
    }

    if (Array.isArray(nodes)) {
        nodes.forEach(node => {
            const id = node?.id || node?.nodeId;
            if (id && !connectedNodes.has(String(id)) && nodes.length > 1) {
                warnings.push({
                    nodeId: id,
                    field: 'connection',
                    message: `Node "${node.type}" is not connected to the workflow`
                });
            }
        });
    }

    // Check for cycles
    if (hasCycle(nodes, edges)) {
        errors.push({
            nodeId: null,
            field: 'workflow',
            message: 'Workflow contains cycles which may cause infinite loops'
        });
    }

    // Check for start node (schedule or selectInstagramPost or instagram)
    const hasStartNode = Array.isArray(nodes) && nodes.some(node => ['schedule', 'selectInstagramPost', 'instagram'].includes(node?.type));
    if (!hasStartNode && Array.isArray(nodes) && nodes.length > 0) {
        errors.push({
            nodeId: null,
            field: 'workflow',
            message: 'Workflow must have a trigger node (Schedule or Select Instagram Post)'
        });
    }

    return {
        isValid: errors.length === 0,
        errors,
        warnings,
        nodeErrors: Object.fromEntries(nodeErrors),
        nodeWarnings: Object.fromEntries(nodeWarnings)
    };
};

const hasCycle = (nodes, edges) => {
    if (!Array.isArray(nodes) || !Array.isArray(edges) || nodes.length === 0) return false;
    const graph = new Map();
    const visited = new Set();
    const recursionStack = new Set();

    nodes.forEach(node => {
        const id = node?.id || node?.nodeId;
        if (id) {
            graph.set(String(id), []);
        }
    });

    edges.forEach(edge => {
        const source = edge?.source || edge?.from;
        const target = edge?.target || edge?.to;
        if (source && target) {
            const s = String(source);
            const t = String(target);
            if (!graph.has(s)) {
                graph.set(s, []);
            }
            graph.get(s).push(t);
        }
    });

    const hasCycleUtil = (nodeId) => {
        if (recursionStack.has(nodeId)) return true;
        if (visited.has(nodeId)) return false;

        visited.add(nodeId);
        recursionStack.add(nodeId);

        const neighbors = graph.get(nodeId) || [];
        for (const neighbor of neighbors) {
            if (hasCycleUtil(neighbor)) return true;
        }

        recursionStack.delete(nodeId);
        return false;
    };

    for (const [nodeId] of graph) {
        if (hasCycleUtil(nodeId)) return true;
    }
    return false;
};