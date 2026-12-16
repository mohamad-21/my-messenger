import { getCurrentUser } from "@/modules/auth/api";
import ChatStoreProvider from "@/store/chat-store-provider";
import ChatListWrapper from "@/modules/chat/components/chat-list-wrapper";
import { StaleChatView } from "@/modules/chat/components/private-chat-view";
import CreateInfoForm from "@/modules/profile/components/create-info-form";

export default async function HomePage({ searchParams }: PageProps<"/">) {
  const user = await getCurrentUser();
  let { search } = await searchParams;

  search = Array.isArray(search) ? search.toString() : search;

  if (!user?.profile?.firstname)
    return (
      <div className="page items-center justify-center">
        <CreateInfoForm />
      </div>
    );

  return (
    <ChatStoreProvider user={user}>
      <div className="flex">
        <ChatListWrapper user={user} search={search} />
        <StaleChatView />
      </div>
    </ChatStoreProvider>
  );
}
