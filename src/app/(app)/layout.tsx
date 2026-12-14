import { TabBar, ToastHost } from "@/components/shell/app-shell";
import { HouseProvider } from "@/lib/house/house-provider";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <HouseProvider>
      <TabBar />
      {children}
      <ToastHost />
    </HouseProvider>
  );
}
