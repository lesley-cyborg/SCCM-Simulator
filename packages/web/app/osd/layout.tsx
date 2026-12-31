import { TreePane } from "@/components/TreePane";

export default function OsdLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <TreePane />
      {children}
    </>
  );
}