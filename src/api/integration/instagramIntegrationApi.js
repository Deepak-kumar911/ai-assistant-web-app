import { getApiWithToken, postApiWithToken } from "../apiInterface"

export const connectInstagramApi = (params = {})=>{
    const query = new URLSearchParams(params).toString();
    return getApiWithToken(`integrations/instagram/connect${query ? `?${query}` : ""}`)
}

export const instagramCallbackApi = (payload) => {
    return postApiWithToken(`integrations/instagram/callback`, payload);
}

export const getInstagramAccessTokenApi = ({code="",aiAgentId="",categoryId=""})=>{
    const params = new URLSearchParams();
    if (code) params.append("code", code);
    if (aiAgentId) params.append("aiAgentId", aiAgentId);
    if (categoryId) params.append("categoryId", categoryId);
    const query = params.toString();
    return getApiWithToken(`integrations/instagram/auth/callback${query ? `?${query}` : ""}`)
}

export const createInstaMediaContainerApi = (payload)=>{
    return  postApiWithToken(`integrations/instagram/media/containers`,payload)
}

export const publishMediaContainerApi = (payload)=>{
    return  postApiWithToken(`integrations/instagram/media/publish`,payload)
}

export const getInstagramInsightsApi = (agentId = "", timeRange = "7d") => {
    const params = new URLSearchParams();
    if (agentId && agentId !== "all") params.append("agentId", agentId);
    if (timeRange) params.append("timeRange", timeRange);
    const queryString = params.toString();
    return getApiWithToken(`integrations/instagram/insights${queryString ? `?${queryString}` : ""}`);
}

// Instagram Direct Inbox Live Endpoints (Tasks 51, 52, 54)
export const getInstagramConversationsApi = (params = {}) => {
    const query = new URLSearchParams();
    if (params.refresh) query.append("refresh", "true");
    if (params.agentId) query.append("agentId", params.agentId);
    if (params.platformId) query.append("platformId", params.platformId);
    const qStr = query.toString();
    return getApiWithToken(`integrations/instagram/conversations${qStr ? `?${qStr}` : ""}`);
};

export const getInstagramConversationMessagesApi = (conversationId, params = {}) => {
    const query = new URLSearchParams();
    if (params.refresh) query.append("refresh", "true");
    const qStr = query.toString();
    return getApiWithToken(`integrations/instagram/conversations/${conversationId}/messages${qStr ? `?${qStr}` : ""}`);
};

export const sendInstagramReplyApi = (conversationId, payload = {}) => {
    return postApiWithToken(`integrations/instagram/conversations/${conversationId}/reply`, payload);
};

export const toggleInstagramTakeoverApi = (conversationId, payload = {}) => {
    return postApiWithToken(`integrations/instagram/conversations/${conversationId}/takeover`, payload);
};