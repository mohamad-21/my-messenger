"use client";

import { Button } from "@/components/ui/button";
import { HomeIcon, MailCheckIcon } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { verifyEmail } from "../actions";

type Props = {
  token: string;
};

type Result = { err?: boolean; message?: string };

export default function VerifyEmailForm({ token }: Props) {
  const [result, setResult] = useState<Result | null>(null);
  const [isPending, startTransition] = useTransition();

  function onVerify() {
    startTransition(async () => {
      const resp = await verifyEmail(token);

      setResult(resp);
    });
  }

  if (!result) {
    return (
      <div className="page page-narrow items-center mt-20">
        <h1 className="sm:text-2xl text-xl">Verify your email</h1>
        <p className="text-muted-foreground">
          Click the button below to confirm your email address.
        </p>
        <Button variant="default" size="lg" onClick={onVerify}>
          <MailCheckIcon />
          Verify email
        </Button>
      </div>
    );
  }

  return (
    <div className="page page-narrow items-center mt-20">
      {result.err ? (
        <h1 className="sm:text-2xl text-xl text-danger">{result.message}</h1>
      ) : (
        <h1 className="sm:text-2xl text-xl text-success">{result.message}</h1>
      )}
      <Link
        href="/"
        className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 rounded-lg hover:bg-gray-100"
      >
        <HomeIcon /> Main
      </Link>
    </div>
  );
}
