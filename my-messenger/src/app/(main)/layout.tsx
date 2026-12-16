export const dynamic = "force-dynamic";

export default function Layout({ children, profile }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-screen w-full">
      <main className="flex flex-col flex-4">
        {children}
        {profile}
      </main>
    </div>
  );
}
