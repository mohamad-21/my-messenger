import { type SearchChatItem } from "../types";
import ChatSearchItem from "./chat-search-item";

export default function SearchChatList({
  chatlist,
}: {
  chatlist: SearchChatItem[];
}) {
  return (
    <div className="flex flex-col gap-2 w-full">
      {chatlist.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-6">No results found</p>
      ) : (
        chatlist.map(chat => (
          <ChatSearchItem key={chat.link} chat={chat} />
        ))
      )}
    </div>
  );
}
