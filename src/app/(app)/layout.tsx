import { DemoBar, TabBar, ToastHost } from "@/components/shell/demo-shell";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <DemoBar />
      <TabBar />
      {children}
      <ToastHost />
    </>
  );
}
