import { TreePane } from "@/components/TreePane";

export default function AdministrationLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <TreePane />
      {children}
    </>
  );
}