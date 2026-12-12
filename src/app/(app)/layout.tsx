import { DemoBar, TabBar, ToastHost } from "@/components/shell/demo-shell";
import { HouseProvider } from "@/lib/house/house-provider";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <HouseProvider>
      <DemoBar />
      <TabBar />
      {children}
      <ToastHost />
    </HouseProvider>
  );
}
