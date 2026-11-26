import React from "react";
import ChatInbox from "../../inbox/ChatInbox";

export default function InstagramInboxTab() {
  return (
    <div className="w-full h-full min-h-[calc(100vh-4.25rem)]">
      <ChatInbox fixedPlatform="instagram" hidePlatformFilter={true} />
    </div>
  );
}
