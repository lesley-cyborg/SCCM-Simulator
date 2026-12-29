import { TreePane } from "@/components/TreePane";

export default function MonitoringLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <TreePane />
      {children}
    </>
  );
}