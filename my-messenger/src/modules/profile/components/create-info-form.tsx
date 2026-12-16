"use client";

import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { zodResolver } from "@hookform/resolvers/zod";
import { ImagePlusIcon } from "lucide-react";
import { ChangeEvent, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import z from "zod";
import { updateProfileInfo } from "../actions";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { useRouter } from "next/navigation";

const createInfoSchema = z.object({
  firstname: z.string().trim().min(1, "first name is required"),
  lastname: z.string().optional(),
  imageFile: z.file().optional(),
});

export default function CreateInfoForm() {
  const form = useForm<z.infer<typeof createInfoSchema>>({
    defaultValues: {
      firstname: "",
      lastname: "",
    },
    resolver: zodResolver(createInfoSchema),
  });

  const router = useRouter();

  const [tempImageUrl, setTempImageUrl] = useState("");

  const fileRef = useRef<HTMLInputElement | null>(null);

  async function onSubmit({
    firstname,
    lastname,
    imageFile,
  }: z.infer<typeof createInfoSchema>) {
    try {
      await updateProfileInfo({ firstname, lastname }, imageFile);
      router.refresh();
    } catch (err: any) {
      toast.add({ title: err.message, type: "error" });
    }
  }

  function onUploadImage(e: ChangeEvent<HTMLInputElement>) {
    setTempImageUrl("");
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size >= 1000000) {
      toast.add({ title: "file size cannot be bigger than 500K", type: "error" });
      return;
    }

    form.setValue("imageFile", file);

    const blob = URL.createObjectURL(file);
    setTempImageUrl(blob);
  }

  return (
    <Card className="w-full max-w-sm">
      <CardHeader className="text-center">
        <Button
          size="icon-lg"
          className="size-16 rounded-full mb-3 overflow-hidden mx-auto"
          onClick={() => fileRef.current?.click()}
          variant="outline"
        >
          {tempImageUrl ? (
            <img
              src={tempImageUrl}
              className="size-10 rounded-full"
              alt="temp"
            />
          ) : (
            <ImagePlusIcon className="size-8" />
          )}
        </Button>
        <h2 className="text-2xl font-bold">Profile info</h2>
        <p className="text-muted-foreground">Enter your name and add a profile photo</p>
      </CardHeader>
      <CardContent>
        <form className="space-y-5" onSubmit={form.handleSubmit(onSubmit)}>
          <input
            type="file"
            onChange={onUploadImage}
            ref={fileRef}
            accept="image/*"
            hidden
          />
          <Controller
            name="firstname"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel>First name</FieldLabel>
                <Input
                  disabled={form.formState.isSubmitting}
                  type="text"
                  {...field}
                  className="sm:text-base"
                  placeholder="First name"
                />
                {fieldState.error && (
                  <FieldError>{fieldState.error.message}</FieldError>
                )}
              </Field>
            )}
          />

          <Controller
            name="lastname"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel>Last name</FieldLabel>
                <Input
                  disabled={form.formState.isSubmitting}
                  type="text"
                  {...field}
                  className="sm:text-base"
                  placeholder="Last name"
                />
                {fieldState.error && (
                  <FieldError>{fieldState.error.message}</FieldError>
                )}
              </Field>
            )}
          />

          <Button
            type="submit"
            className="w-full"
            disabled={form.formState.isSubmitting}
          >
            {form.formState.isSubmitting && <Spinner />}
            {form.formState.isSubmitting ? "Updating..." : "Update info"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
