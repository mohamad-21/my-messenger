import VerifyEmailForm from "@/modules/auth/components/verify-email-form";
import Link from "next/link";
import { redirect } from "next/navigation";
import React from "react";

export const metadata = {
  title: "Email Verification",
};

export default async function VerifyEmailPage({
  searchParams,
}: PageProps<"/auth/verify-email">) {
  const { token } = await searchParams;

  if (Array.isArray(token)) redirect("/");

  if (!token?.trim())
    return (
      <div className="page items-center mt-20">
        <h1 className="sm:text-2xl text-xl">Where is token exactly?</h1>
        <h1 className="sm:text-2xl text-xl">
          Want to verify with something magic???
        </h1>

        <Link
          href="/"
          className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
        >
          Please turn back to home instantly
        </Link>
      </div>
    );

  return <VerifyEmailForm token={token} />;
}
