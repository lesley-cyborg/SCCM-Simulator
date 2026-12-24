import { TreePane } from "@/components/TreePane";


export default function AssetsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <TreePane />
      {children}
    </>
  );
}