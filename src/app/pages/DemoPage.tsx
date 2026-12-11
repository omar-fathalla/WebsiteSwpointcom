import { useEffect } from "react";
import { TashilDemoSection } from "../components/demo/TashilDemoSection";

/** /demo — English LTR Tashil request-a-demo page inside the main MD3 React app. */
export function DemoPage() {
  useEffect(() => {
    if (!window.location.hash) {
      window.scrollTo(0, 0);
    }
  }, []);

  return <TashilDemoSection />;
}
