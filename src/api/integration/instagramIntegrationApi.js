import { getApiWithToken, postApiWithToken } from "../apiInterface"

export const connectInstagramApi = (params = {})=>{
    const query = new URLSearchParams(params).toString();
    return getApiWithToken(`integration/instagram/connectInstagram${query ? `?${query}` : ""}`)
}

export const instagramCallbackApi = (payload) => {
    return postApiWithToken(`integration/instagram/callback`, payload);
}

export const getInstagramAccessTokenApi = ({code="",aiAgentId="",categoryId=""})=>{
    return getApiWithToken(`integration/instagram/auth/access-token/${aiAgentId}/${categoryId}?code=${code}`)
}

export const createInstaMediaContainerApi = (payload)=>{
    return  postApiWithToken(`integration/instagram/media/createContainer`,payload)
}

export const publishMediaContainerApi = (payload)=>{
    return  postApiWithToken(`integration/instagram/media/publishMediaContainer`,payload)
}

export const getInstagramInsightsApi = (agentId = "", timeRange = "7d") => {
    const params = new URLSearchParams();
    if (agentId && agentId !== "all") params.append("agentId", agentId);
    if (timeRange) params.append("timeRange", timeRange);
    const queryString = params.toString();
    return getApiWithToken(`integration/instagram/insights${queryString ? `?${queryString}` : ""}`);
}

// Instagram Direct Inbox Live Endpoints (Tasks 51, 52, 54)
export const getInstagramConversationsApi = (params = {}) => {
    const query = new URLSearchParams();
    if (params.refresh) query.append("refresh", "true");
    if (params.agentId) query.append("agentId", params.agentId);
    if (params.platformId) query.append("platformId", params.platformId);
    const qStr = query.toString();
    return getApiWithToken(`integration/instagram/conversations${qStr ? `?${qStr}` : ""}`);
};

export const getInstagramConversationMessagesApi = (conversationId, params = {}) => {
    const query = new URLSearchParams();
    if (params.refresh) query.append("refresh", "true");
    const qStr = query.toString();
    return getApiWithToken(`integration/instagram/conversations/${conversationId}/messages${qStr ? `?${qStr}` : ""}`);
};

export const sendInstagramReplyApi = (conversationId, payload = {}) => {
    return postApiWithToken(`integration/instagram/conversations/${conversationId}/reply`, payload);
};

export const toggleInstagramTakeoverApi = (conversationId, payload = {}) => {
    return postApiWithToken(`integration/instagram/conversations/${conversationId}/takeover`, payload);
};