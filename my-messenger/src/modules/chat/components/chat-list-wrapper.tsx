import { CurrentUser } from "@/modules/user/types";
import ChatList from "./chat-list";
import TopHeader from "@/modules/main/components/top-header";
import { cn } from "cn";
import { getChatList, getChatsBySearch } from "../api";
import SearchChatList from "./search-chat-list";

export default async function ChatListWrapper({
  user,
  chatId,
  search,
}: {
  user: CurrentUser;
  chatId?: string;
  search?: string;
}) {
  if (search) {
    const data = await getChatsBySearch(search);

    return (
      <ChatListContainer chatId={chatId}>
        <TopHeader user={user} />
        <SearchChatList chatlist={data} />
      </ChatListContainer>
    );
  }

  const data = await getChatList();

  return (
    <ChatListContainer chatId={chatId}>
      <TopHeader user={user} />
      <ChatList user={user} chatlist={data} />
    </ChatListContainer>
  );
}

export function ChatListContainer({ chatId, children }: { chatId?: string, children: React.ReactNode }) {
  return (
    <div className={cn("p-4 h-screen overflow-hidden", chatId ? "md:flex hidden w-120" : "flex md:w-120 w-full")}>
      <div
        className="bg-card flex flex-col py-2 px-3 gap-6 rounded-3xl overflow-auto w-full"
      >
        {children}
      </div>
    </div>
  );
}