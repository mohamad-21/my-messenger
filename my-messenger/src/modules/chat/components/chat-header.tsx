import React from "react";

export default function ChatHeader({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="sticky top-0 z-1 pt-4 backdrop-blur-xs">
      <div className="absolute -top-5 left-0 right-0 bg-background/65 h-full w-full"></div>
      <div className="bg-card flex items-center gap-3 rounded-full p-1.5 w-full relative">
        {children}
      </div>
    </div>
  );
}
