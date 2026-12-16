import { joinFullName } from "@/lib/utils";
import { getCurrentUser } from "@/modules/auth/api";
import { getChatInfo } from "@/modules/chat/api";
import ChatListWrapper from "@/modules/chat/components/chat-list-wrapper";
import ChatViewWrapper from "@/modules/chat/components/chat-view-wrapper";
import { ChatType, GroupChatInfo, PrivateChatInfo } from "@/modules/chat/types";
import ChatStoreProvider from "@/store/chat-store-provider";
import { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import ChatFallback from "@/modules/chat/components/chat-fallback";
import ChatListFallback from "@/modules/chat/components/chat-list-fallback";

export async function generateMetadata({
  params,
}: PageProps<"/[chatId]">): Promise<Metadata> {
  const { chatId } = await params;

  let info: Awaited<ReturnType<typeof getChatInfo>>;

  try {
    info = await getChatInfo(chatId);
  } catch {
    notFound();
  }

  if (!info) notFound();

  let title = "Chat";

  switch (info.chat.type) {
    case ChatType.SAVED:
      title = "Saved Messages";
      break;

    case ChatType.PRIVATE: {
      const privateInfo = info as PrivateChatInfo;

      title = joinFullName(
        privateInfo.user.profile.firstname,
        privateInfo.user.profile.lastname,
      );
      break;
    }

    case ChatType.GROUP:
      title = (info as GroupChatInfo).group.title;
      break;
  }

  return { title };
}

export default async function ChatPage({
  searchParams,
  params,
}: PageProps<"/[chatId]">) {
  const user = await getCurrentUser();

  let { search } = await searchParams;
  search = Array.isArray(search) ? search.toString() : search;

  const { chatId } = await params;

  return (
    <ChatStoreProvider user={user}>
      <div className="flex overflow-hidden">
        <Suspense fallback={<ChatListFallback />}>
          <ChatListWrapper user={user} chatId={chatId} search={search} />
        </Suspense>

        <Suspense fallback={<ChatFallback />}>
          <ChatViewWrapper key={chatId} user={user} chatId={chatId} />
        </Suspense>
      </div>
    </ChatStoreProvider>
  );
}
