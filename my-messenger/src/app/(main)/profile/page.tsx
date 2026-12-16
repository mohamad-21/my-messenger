import { getCurrentUser } from "@/modules/auth/api";
import ProfileInfoModal from "@/modules/profile/components/profile-info-modal";

export default async function ProfilePage() {
  const user = await getCurrentUser();
  return <ProfileInfoModal user={user!} />;
}
