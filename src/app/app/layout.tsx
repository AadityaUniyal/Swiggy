import Shell from "./shell";

export const metadata = { title: "App" };

export default function AppLayout({ children }: LayoutProps<"/app">) {
  return <Shell>{children}</Shell>;
}
