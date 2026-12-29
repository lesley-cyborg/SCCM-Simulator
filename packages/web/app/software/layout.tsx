import { TreePane } from "@/components/TreePane";

export default function SoftwareLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <TreePane />
      {children}
    </>
  );
}