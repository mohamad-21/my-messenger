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

const signupSchema = z
  .object({
    email: z.email(),
    password: z.string().min(5),
    confirmPassword: z.string(),
  })
  .refine(({ password, confirmPassword }) => password === confirmPassword, {
    path: ["confirmPassword"],
    error: "passwords don't match",
    abort: true,
  });

export default function SignupForm() {
  const router = useRouter();

  const form = useForm<z.infer<typeof signupSchema>>({
    defaultValues: {
      email: "",
      password: "",
      confirmPassword: "",
    },
    resolver: zodResolver(signupSchema),
  });

  async function onAttemtSignup({
    email,
    password,
  }: z.infer<typeof signupSchema>) {
    try {
      await httpClient.post("/auth/signup", {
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

  const isFieldsEmpty =
    form.watch("email").trim().length === 0 ||
    form.watch("password").trim().length === 0 ||
    form.watch("confirmPassword").trim().length === 0;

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
          <CardTitle className="text-2xl">Signup for a new account</CardTitle>
          <CardDescription>
            Create your account to start messaging
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            className="space-y-3"
            onSubmit={form.handleSubmit(onAttemtSignup)}
          >

            <Controller
              name="email"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <Input
                    aria-invalid={fieldState.invalid}
                    type="email"
                    disabled={isPending}
                    {...field}
                    className="sm:text-base"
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
                    aria-invalid={fieldState.invalid}
                    type="password"
                    disabled={isPending}
                    {...field}
                    className="sm:text-base"
                    placeholder="Password"
                  />
                  {fieldState.error && (
                    <FieldError>{fieldState.error.message}</FieldError>
                  )}
                </Field>
              )}
            />
            <Controller
              name="confirmPassword"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <Input
                    aria-invalid={fieldState.invalid}
                    type="password"
                    disabled={isPending}
                    {...field}
                    className="sm:text-base"
                    placeholder="Confirm password"
                  />
                  {fieldState.error && (
                    <FieldError>{fieldState.error.message}</FieldError>
                  )}
                </Field>
              )}
            />

            <div className="space-y-2 mt-4">
              <Button
                size="lg"
                className="w-full"
                type="submit"
                disabled={isFieldsEmpty || isPending || Object.keys(form.formState.errors).length > 0}
              >
                {isPending && <Spinner />}
                {isPending ? "Please wait..." : "Sign up"}
              </Button>

              <GoogleButton mode="signup" disabled={isPending} />
            </div>

          </form>


          <p className="text-sm text-center">
            Already have an account?{" "}
            <Link className="text-primary" href="/auth/signin">
              Sign in
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
