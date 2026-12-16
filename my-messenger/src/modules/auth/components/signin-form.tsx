"use client";

import { httpClient } from "@/lib/http-client";
import { getApiMessage } from "@/lib/utils";
import { User } from "@/modules/user/types";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeftIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import z from "zod";
import GoogleButton from "./google-button";
import { toast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Field, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const signinSchema = z.object({
  email: z.email(),
  password: z.string(),
});

export default function SigninForm() {
  const router = useRouter();

  const form = useForm<z.infer<typeof signinSchema>>({
    defaultValues: {
      email: "",
      password: "",
    },
    resolver: zodResolver(signinSchema),
  });

  async function onAttemtsignin({
    email,
    password,
  }: z.infer<typeof signinSchema>) {
    try {
      await httpClient.post<User>("/auth/signin", {
        email,
        password,
      });

      router.replace("/");
    } catch (err: any) {
      const message = getApiMessage(err);
      if (message) {
        toast.add({ title: message, type: "error" });
        return form.setError("root", { message });
      }

      toast.add({ title: message, type: "error" });
    }
  }

  async function signinWithTestAccount() {
    try {
      await httpClient.post<User>("/auth/signin", {
        email: "test@test.com",
        password: "1234567",
      });

      router.replace("/");
    } catch (err: any) {
      const message = getApiMessage(err);
      if (message) {
        toast.add({ title: message, type: "error" });
        return form.setError("root", { message });
      }

      toast.add({ title: message, type: "error" });
    }
  }

  const isFieldsEmpty =
    form.watch("email").trim().length === 0 ||
    form.watch("password").trim().length === 0;

  const isPending = form.formState.isSubmitting;

  return (
    <div className="flex flex-col items-center justify-center bg-linear-to-t from-background to-accent sm:p-10 py-12 px-8 sm:px-10">
      <Button
        variant="ghost"
        size="icon-lg"
        className="absolute top-5 left-4"
        disabled={isPending}
        onClick={() => router.back()}
      >
        <ArrowLeftIcon className="size-5" />
      </Button>
      <Card className="w-full max-w-md">
        <CardHeader className="grid place-items-center">
          <Image src="/logo.png" width="80" height="80" alt="messenger" />
          <CardTitle className="text-2xl">Sign in</CardTitle>
          <CardDescription>
            Sign in to your account to continue
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            className="space-y-3"
            onSubmit={form.handleSubmit(onAttemtsignin)}
          >
            <Controller
              name="email"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <Input
                    aria-invalid={Boolean(fieldState.invalid || form.formState.errors.root?.message)}
                    disabled={isPending}
                    type="email"
                    {...field}
                    placeholder="Email"
                  />
                  {fieldState.error && (
                    <FieldError>{fieldState.error.message}</FieldError>
                  )}
                </Field>
              )}
            />
            <Controller
              name="password"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <Input
                    aria-invalid={Boolean(fieldState.invalid || form.formState.errors.root?.message)}
                    disabled={isPending}
                    type="password"
                    {...field}
                    placeholder="Password"
                  />
                  {fieldState.error && (
                    <FieldError>{fieldState.error.message}</FieldError>
                  )}
                </Field>
              )}
            />

            <FieldError>{form.getErrors("root")?.message}</FieldError>

            <div className="space-y-2 mt-4">
              <Button
                size="lg"
                className="w-full"
                type="submit"
                disabled={isFieldsEmpty || isPending}
              >
                {isPending && <Spinner />}
                {isPending ? "Please wait..." : "Sign in"}
              </Button>

              <GoogleButton disabled={isPending} />

              <Button
                size="lg"
                variant="outline"
                className="w-full"
                disabled={isPending}
                onClick={signinWithTestAccount}
              >
                Sign in with test account
              </Button>
            </div>

          </form>

          <p className="text-sm text-center">
            Don't have an account?{" "}
            <Link className="text-primary" href="/auth/signup">
              Sign up
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
