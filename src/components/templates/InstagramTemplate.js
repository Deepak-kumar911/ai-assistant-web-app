// components/templates/InstagramTemplate.js
import { nanoid } from 'nanoid';
import { format, addDays } from 'date-fns';

const genId = (prefix = 'node') => {
  try {
    return `${prefix}_${nanoid(8)}`;
  } catch {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  }
};

/**
 * Generates a fresh Post Scheduler workflow template
 */
export const getInstagramPostSchedulerTemplate = (initialData = {}) => {
  const scheduleId = genId('schedule');
  const instaId = genId('insta');
  const commentId = genId('comment');
  const dmId = genId('dm');

  const now = new Date();
  const tomorrow = addDays(now, 1);
  const tomorrowDateStr = format(tomorrow, 'yyyy-MM-dd');
  const currentTimeStr = format(now, 'HH:mm');
  const localScheduleDate = new Date(
    tomorrow.getFullYear(),
    tomorrow.getMonth(),
    tomorrow.getDate(),
    now.getHours(),
    now.getMinutes(),
    0,
    0
  );

  return {
    nodes: [
      {
        id: scheduleId,
        type: 'schedule',
        position: { x: 50, y: 120 },
        data: {
          scheduleType: 'future',
          interval: 'one-time',
          scheduledDate: tomorrowDateStr,
          scheduledTime: currentTimeStr,
          scheduleTime: localScheduleDate.toISOString(),
          timezoneOffsetMinutes: now.getTimezoneOffset(),
        }
      },
      {
        id: instaId,
        type: 'instagram',
        position: { x: 420, y: 120 },
        data: {
          credentialId: initialData.credentialId || '',
          credentialName: initialData.credentialName || '',
          igUserId: initialData.igUserId || '',
          postType: 'post',
          media: [],
          caption: '',
          hashtags: [],
          location: '',
          firstComment: ''
        }
      },
      {
        id: commentId,
        type: 'commentReply',
        position: { x: 800, y: 120 },
        data: {
          mode: 'keyword',
          keywords: ['link', 'price', 'info'],
          keyword: 'link',
          reply: 'Thanks for reaching out! Check your DMs 🚀',
          prompt: ''
        }
      },
      {
        id: dmId,
        type: 'dm',
        position: { x: 1180, y: 120 },
        data: {
          dmType: 'text',
          text: 'Hey {{username}}! Here is the details you requested 🎁'
        }
      }
    ],
    edges: [
      {
        id: `e_${scheduleId}_${instaId}`,
        source: scheduleId,
        target: instaId,
        sourceHandle: 'schedule',
        targetHandle: 'in',
        animated: true,
        style: { stroke: '#06B6D4', strokeWidth: 2 },
        markerEnd: { type: 'arrowclosed', color: '#06B6D4' },
      },
      {
        id: `e_${instaId}_${commentId}`,
        source: instaId,
        target: commentId,
        sourceHandle: 'comments',
        targetHandle: 'keyword',
        animated: true,
        style: { stroke: '#06B6D4', strokeWidth: 2 },
        markerEnd: { type: 'arrowclosed', color: '#06B6D4' },
      },
      {
        id: `e_${commentId}_${dmId}`,
        source: commentId,
        target: dmId,
        sourceHandle: 'reply',
        targetHandle: 'in',
        animated: true,
        style: { stroke: '#06B6D4', strokeWidth: 2 },
        markerEnd: { type: 'arrowclosed', color: '#06B6D4' },
      }
    ]
  };
};

/**
 * Generates a fresh Comment Automation workflow template
 * Triggered from existing published posts fetched from the user's account
 */
export const getInstagramCommentWorkflowTemplate = () => {
  const postSelectId = genId('select_post');
  const commentId = genId('comment');
  const dmId = genId('dm');

  return {
    nodes: [
      {
        id: postSelectId,
        type: 'selectInstagramPost',
        position: { x: 80, y: 150 },
        data: {
          postId: '',
          caption: '',
          mediaUrl: '',
          permalink: '',
          mediaType: 'IMAGE'
        }
      },
      {
        id: commentId,
        type: 'commentReply',
        position: { x: 500, y: 150 },
        data: {
          mode: 'keyword',
          keywords: ['link', 'send', 'info'],
          keyword: 'link',
          reply: 'Sent you a DM with all details! Check your inbox 🚀',
          prompt: ''
        }
      },
      {
        id: dmId,
        type: 'dm',
        position: { x: 920, y: 150 },
        data: {
          dmType: 'text',
          text: 'Hi {{username}}! Thanks for commenting on our post. Here is the link you requested: https://example.com'
        }
      }
    ],
    edges: [
      {
        id: `e_${postSelectId}_${commentId}`,
        source: postSelectId,
        target: commentId,
        sourceHandle: 'comments',
        targetHandle: 'keyword',
        animated: true,
        style: { stroke: '#06B6D4', strokeWidth: 2 },
        markerEnd: { type: 'arrowclosed', color: '#06B6D4' },
      },
      {
        id: `e_${commentId}_${dmId}`,
        source: commentId,
        target: dmId,
        sourceHandle: 'reply',
        targetHandle: 'in',
        animated: true,
        style: { stroke: '#06B6D4', strokeWidth: 2 },
        markerEnd: { type: 'arrowclosed', color: '#06B6D4' },
      }
    ]
  };
};

// Legacy static export for backward compatibility
export const instagramTemplate = getInstagramPostSchedulerTemplate();
export const instagramCommentWorkflowTemplate = getInstagramCommentWorkflowTemplate();
