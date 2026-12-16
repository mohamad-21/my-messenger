"use server";

import { UTApi } from "uploadthing/server";

export async function uploadPhoto(file: File) {
  const utApi = new UTApi();

  const upload = await utApi.uploadFiles(file);
  return upload
}

export async function removeUploadedPhoto(key: string) {
  const utApi = new UTApi();

  const upload = await utApi.deleteFiles(key);
  return upload.success;
}