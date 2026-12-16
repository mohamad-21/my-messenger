import { LoaderCircle } from "lucide-react";

export default function PageLoadingModal() {
  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-background/20 backdrop-blur-md">
      <LoaderCircle className="size-6 animate-spin text-primary" />
    </div>
  );
}