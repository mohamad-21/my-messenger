export interface User {
  id: string;
  username: string | null;
  email: string;
  emailVerifiedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ProfileImage {
  id: string;
  imageUrl: string;
  imageKey: string;
  createdAt: string;
  updatedAt: string;
}

export type PresenceUpdate = {
  userId: string;
  status: "online" | "offline";
  lastSeenAt: string | null;
};

export interface Profile {
  id: string;
  firstname: string;
  lastname: string | null;
  biography: string | null;
  images: ProfileImage[];
  isOnline: boolean;
  lastSeenAt: Date | null;
}

export interface CurrentUser extends User {
  profile: Profile;
}

export interface UserDetails extends Omit<User, "emailVerifiedAt"> {
  profile: Profile;
}
