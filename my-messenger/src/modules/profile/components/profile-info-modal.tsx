"use client";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Field, FieldError } from "@/components/ui/field";
import ImageShowModal from "@/components/ui/image-show-modal";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { BIO_MAX_LENGTH } from "@/lib/constants";
import { joinFullName } from "@/lib/utils";
import { getCurrentUser } from "@/modules/auth/api";
import { CurrentUser, Profile } from "@/modules/user/types";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AtSignIcon,
  Edit2Icon,
  MailIcon,
  PlusIcon,
  RefreshCcw,
  Trash2Icon,
  UserCircle2Icon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import {
  ChangeEvent,
  SubmitEvent,
  useEffect,
  useRef,
  useState,
  useTransition
} from "react";
import { Controller, useForm } from "react-hook-form";
import z from "zod";
import { deleteProfileImage, updateProfileInfo } from "../actions";
import { chooseUsernameSchema } from "../types";
import ProfileImage from "./profile-image";

export default function ProfileInfoModal({
  user: initialUser,
}: {
  user: CurrentUser;
}) {
  const { data: user } = useQuery({
    queryKey: ["current-user"],
    queryFn: () => getCurrentUser(),
    initialData: initialUser,
  });
  const { profile } = user!;

  const profileImage = profile.images[0]?.imageUrl;

  const [bioLengthRemaining, setBioLengthRemaining] = useState(
    BIO_MAX_LENGTH - (profile.biography?.length ?? 0),
  );
  const [bio, setBio] = useState(profile.biography || "");
  const [isUpdatingBio, setIsUpdatingBio] = useState(false);
  const [openChangeNameModal, setOpenChangeNameModal] = useState(false);
  const [openChangeUsernameModal, setOpenChangeUsernameModal] = useState(false);
  const [openImageModal, setOpenImageModal] = useState(false);

  const fileRef = useRef<HTMLInputElement | null>(null);

  const router = useRouter();
  const [isPendingProfileUpdate, startTransition] = useTransition();

  const queryClient = useQueryClient();

  async function onUpdateBio() {
    await updateProfileInfo({ biography: bio }).then(() =>
      queryClient.invalidateQueries({
        queryKey: ["current-user"],
      }),
    );
    setIsUpdatingBio(false);
  }

  function onUploadImage(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size >= 1000000) {
      toast.add({ title: "file size cannot bigger than 500K", type: "error" });
      return;
    }

    startTransition(async () => {
      const err = await updateProfileInfo(null, file);
      if (err) {
        toast.add({ title: err, type: "error" });
      } else {
        queryClient.invalidateQueries({
          queryKey: ["current-user"],
        });
      }
    });
  }

  async function onDeleteImage() {
    if (!profile.images.length) return;
    const err = await deleteProfileImage(profile.images[0].id);
    if (err) {
      toast.add({ title: err, type: "error" });
      return;
    }

    toast.add({ title: "photo deleted" });

    queryClient.invalidateQueries({
      queryKey: ["current-user"],
    });
  }

  return (
    <>
      <Dialog defaultOpen onOpenChange={open => router.back()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Profile Info</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-6 max-h-124 no-scrollbar overflow-auto">
            <div className="flex flex-col items-center gap-4">
              <div className="relative">
                <ProfileImage
                  src={profileImage}
                  title={profile.firstname}
                  size="xl"
                  onClick={() => {
                    if (profileImage) setOpenImageModal(true);
                  }}
                  isUpdating={isPendingProfileUpdate}
                />

                {profile.images.length ? (
                  <DropdownMenu>
                    <DropdownMenuTrigger render={<Button
                      className="absolute bottom-0 right-0 rounded-full"
                      size="icon-sm"
                    />}>

                      <Edit2Icon />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>

                      <DropdownMenuItem
                        onClick={() => fileRef.current?.click()}
                      >
                        <RefreshCcw />
                        <span className="ml-2">Replace</span>
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={onDeleteImage}>
                        <Trash2Icon />
                        <span className="ml-2">Delete</span>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                ) : (
                  <Button
                    className="absolute bottom-0 right-0 rounded-full!"
                    size="icon-sm"
                    onClick={() => fileRef.current?.click()}
                  >
                    <PlusIcon />
                  </Button>
                )}

                <input
                  type="file"
                  onChange={onUploadImage}
                  ref={fileRef}
                  accept="image/*"
                  hidden
                />
              </div>

              <div className="text-center">
                <h2 className="text-xl font-medium text-foreground">
                  {joinFullName(profile.firstname, profile.lastname)}
                </h2>

                <p
                  className={
                    profile.isOnline ? "text-blue-300" : "text-muted-foreground"
                  }
                >
                  {profile.isOnline ? "online" : "offline"}
                </p>
              </div>
            </div>
            <div className="flex flex-col">
              <div className="flex">
                <textarea
                  placeholder="bio"
                  className="resize-none border-none text-foreground field-sizing-content outline-none text-base w-full max-h-30 no-scrollbar"
                  maxLength={BIO_MAX_LENGTH}
                  value={bio}
                  onChange={e => setBio(e.target.value)}
                  onInput={e => {
                    if (!isUpdatingBio) {
                      setIsUpdatingBio(true);
                    }
                    setBioLengthRemaining(
                      BIO_MAX_LENGTH - e.currentTarget.value.length,
                    );
                  }}
                />
                <p className="text-sm ml-1.5 pt-0.5">
                  {bioLengthRemaining}
                </p>
              </div>
              {isUpdatingBio && (
                <Button
                  className="mt-4 mb-1 self-end text-foreground"
                  variant="outline"
                  onClick={onUpdateBio}
                >
                  Save
                </Button>
              )}

              <p className="text-muted-foreground text-sm mt-3">
                Add details about yourself or something you would like
              </p>
            </div>

            <div className="flex flex-col gap-3">
              <Button
                className="justify-between w-full gap-4"
                variant="outline"
                size="lg"
                onClick={() => setOpenChangeNameModal(true)}
              >
                <div className="flex items-center gap-2">
                  <UserCircle2Icon className="size-5" />
                  <h3 className="text-base">Name</h3>
                </div>
                <h3 className="text-base text-accent-soft-foreground ml-auto truncate">
                  {joinFullName(profile.firstname, profile.lastname)}
                </h3>
              </Button>

              <Button
                className="justify-between w-full gap-4"
                variant="outline"
                size="lg"
              >
                <div className="flex items-center gap-2">
                  <MailIcon className="size-5" />
                  <h3 className="text-base">Email</h3>
                </div>
                <h3 className="text-base text-accent-soft-foreground ml-auto truncate">
                  {user!.email}
                </h3>
              </Button>

              <div>
                <Button
                  className="justify-between w-full gap-4"
                  variant="outline"
                  size="lg"
                  onClick={() => setOpenChangeUsernameModal(true)}
                >
                  <div className="flex items-center gap-2">
                    <AtSignIcon className="size-5" />
                    <h3 className="text-base">Username</h3>
                  </div>
                  <h3 className="text-base text-accent-soft-foreground ml-auto truncate">
                    {user!.username || "Empty"}
                  </h3>
                </Button>
                <p className="text-muted-foreground mt-3">
                  having username lets people to connect you simpler
                </p>
              </div>
            </div>
          </div>
        </DialogContent>

      </Dialog>
      {openImageModal && (
        <ImageShowModal
          isOpen={openImageModal}
          onOpenChange={() => setOpenImageModal(false)}
          src={profile.images[0].imageUrl}
          alt={profile.firstname}
        />
      )}
      {openChangeNameModal && (
        <ChangeNameModal
          isOpen
          profile={profile}
          onOpenChange={() => setOpenChangeNameModal(false)}
        />
      )}
      {openChangeUsernameModal && (

        <ChooseUsernameModal
          isOpen
          username={user!.username}
          onOpenChange={() => setOpenChangeUsernameModal(false)}
        />
      )}
    </>
  );
}

function ChangeNameModal({
  isOpen,
  profile,
  onOpenChange,
}: {
  isOpen: boolean;
  profile: Profile;
  onOpenChange: (isOpen: boolean) => any;
}) {
  const [firstname, setFirstname] = useState(profile.firstname);
  const [lastname, setLastname] = useState(profile.lastname || "");
  const [isDisabled, setIsDisabled] = useState(false);

  const client = useQueryClient();

  const updateMutate = useMutation({
    mutationFn: ({
      firstname,
      lastname,
    }: {
      firstname: string;
      lastname: string | null;
    }) => updateProfileInfo({ firstname, lastname }),
  });

  async function onNameChange(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!firstname.trim()) {
      return;
    }
    updateMutate.mutate(
      { firstname, lastname },
      {
        onSuccess: () => {
          toast.add({ title: "Changes saved" });
          onOpenChange(false);
          client.invalidateQueries({
            queryKey: ["current-user"],
          });
        },
        onError: (err) => {
          toast.add({ title: err.message, type: "error" });
        },
      },
    );
  }

  useEffect(() => {
    setIsDisabled(!firstname.trim())
  }, [firstname])

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit your name</DialogTitle>
        </DialogHeader>
        <div>
          <form
            onSubmit={onNameChange}
            id="change-name-form"
            className="space-y-3 mt-4"
          >
            <div className="flex flex-col gap-2">
              <Input
                placeholder="First name"
                value={firstname}
                required
                onChange={e => setFirstname(e.target.value)}
                disabled={updateMutate.isPending}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Input
                placeholder="Last name"
                value={lastname}
                onChange={e => setLastname(e.target.value)}
                disabled={updateMutate.isPending}
              />
            </div>
          </form>
        </div>
        <DialogFooter>
          <Button
            variant="ghost"
            onClick={() => onOpenChange(false)}
            disabled={isDisabled}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="ghost"
            form="change-name-form"
            disabled={isDisabled}
          >
            {updateMutate.isPending && (
              <Spinner />
            )}
            {updateMutate.isPending ? "Saving..." : "Save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ChooseUsernameModal({
  isOpen,
  username: defaultUsername,
  onOpenChange,
}: {
  isOpen: boolean;
  username: string | null;
  onOpenChange: (isOpen: boolean) => any;
}) {
  const client = useQueryClient();

  const form = useForm<z.infer<typeof chooseUsernameSchema>>({
    defaultValues: {
      username: defaultUsername || "",
    },
    resolver: zodResolver(chooseUsernameSchema),
    mode: "all",
  });

  const updateMutate = useMutation({
    mutationFn: (value: string) => updateProfileInfo({ username: value }),
    onSuccess: () => {
      toast.add({ title: "Changes saved" });
      onOpenChange(false);
      client.invalidateQueries({
        queryKey: ["current-user"],
      });
    }, onError: (err) => {
      toast.add({ title: err.message, type: "error" });
    },
  });

  function onUsernameChange({
    username,
  }: z.infer<typeof chooseUsernameSchema>) {
    updateMutate.mutate(username);
  }

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Username</DialogTitle>
        </DialogHeader>
        <div>
          <form
            id="username-form"
            onSubmit={form.handleSubmit(onUsernameChange)}
            className="mt-4"
          >
            <Controller
              control={form.control}
              name="username"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <Input
                    {...field}
                    placeholder="@username"
                    className="text-base"
                    aria-invalid={fieldState.invalid}
                    disabled={updateMutate.isPending}
                  />

                  {fieldState.error && (
                    <FieldError>{fieldState.error.message}</FieldError>
                  )}
                </Field>
              )}
            />
            <div className="space-y-3 mt-3">
              <p className="text-muted-foreground">
                Choose username by using a-z, 0-9, underscores and minimum 5
                characters{" "}
              </p>
              <p className="text-muted-foreground">
                Use username to people contact you easier by this username
              </p>
            </div>
          </form>
        </div>

        <DialogFooter>
          <Button
            variant="ghost"
            onClick={() => onOpenChange(false)}
            disabled={updateMutate.isPending}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="ghost"
            form="username-form"
            disabled={updateMutate.isPending}
          >
            {updateMutate.isPending && (
              <Spinner />
            )}
            {updateMutate.isPending ? "Saving..." : "Save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
