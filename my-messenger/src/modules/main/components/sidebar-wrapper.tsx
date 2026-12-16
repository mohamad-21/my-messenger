import { getCurrentUser } from "@/modules/auth/api";
import MainSidebar from "./sidebar";

export default async function MainSidebarWrapper() {
  const user = await getCurrentUser();

  return <MainSidebar user={user!} />;
}
