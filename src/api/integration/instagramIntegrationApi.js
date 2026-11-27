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