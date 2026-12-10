import { useEffect } from "react";
import { TashilDemoSection } from "../components/demo/TashilDemoSection";

interface DemoPageProps {
  readonly onOpenLegal?: (tab: string) => void;
}

/** /demo — English LTR Tashil request-a-demo page inside the main MD3 React app. */
export function DemoPage({ onOpenLegal }: Readonly<DemoPageProps>) {
  useEffect(() => {
    if (!window.location.hash) {
      window.scrollTo(0, 0);
    }
  }, []);

  return <TashilDemoSection onOpenLegal={onOpenLegal} />;
}
