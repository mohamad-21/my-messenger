"use server";

import { httpClient } from "@/lib/http-client/server";
import { getApiMessage } from "@/lib/utils";
import { UTApi } from "uploadthing/server";
import { Profile } from "../user/types";
import { getCurrentUser } from "../auth/api";

export async function updateProfileInfo(
  profile:
    | (Partial<Omit<Profile, "id" | "images">> & { username?: string })
    | null,
  image?: File,
) {
  try {
    if (!profile && !image) return "At least one field is required to update";

    await httpClient.patch<Profile>("/users/profile", {
      ...profile,
    });
    if (image) {
      const ut = new UTApi();
      const { data, error } = await ut.uploadFiles(image);
      if (error) {
        return error.message;
      }

      const user = await getCurrentUser();

      if (user.profile.images.length) {
        await ut.deleteFiles(user.profile.images.map(image => image.imageKey));
      }

      await httpClient.post("/users/profile/image", {
        imageUrl: data.ufsUrl,
        imageKey: data.key,
      });
    }
  } catch (err: unknown) {
    const message = getApiMessage(err);
    throw new Error(message)
  }
}

export async function deleteProfileImage(id: string) {
  try {
    const user = await getCurrentUser();
    const ut = new UTApi();

    const image = user.profile.images.find(image => image.id === id);

    if (!image) throw new Error("image was not found in user images");

    await ut.deleteFiles(image?.imageKey);
    await httpClient.delete(`/users/profile/image/${id}`);
  } catch (err: unknown) {
    const message = getApiMessage(err);
    return message;
  }
}
