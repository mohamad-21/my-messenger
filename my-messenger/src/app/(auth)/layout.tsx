export default function Layout({ children }: LayoutProps<"/">) {
  return <main className="grid min-h-screen w-full">{children}</main>;
}
