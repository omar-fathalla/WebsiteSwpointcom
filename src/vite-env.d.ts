/// <reference types="vite/client" />

type FbqStandardEvent = "PageView" | "Lead" | "Contact" | "CompleteRegistration" | "ViewContent";

interface Window {
  dataLayer?: unknown[];
  fbq?: {
    (command: "init", pixelId: string, params?: Record<string, unknown>): void;
    (command: "track", eventName: FbqStandardEvent, params?: Record<string, unknown>): void;
    (command: "trackCustom", eventName: string, params?: Record<string, unknown>): void;
    (...args: unknown[]): void;
  };
  gtag?: {
    (command: "js", date: Date): void;
    (command: "config", targetId: string, config?: Record<string, unknown>): void;
    (command: "event", eventName: string, params?: Record<string, unknown>): void;
    (command: "set", params: Record<string, unknown>): void;
    (...args: unknown[]): void;
  };
}
