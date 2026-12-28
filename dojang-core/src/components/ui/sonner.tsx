import { Skeleton } from "./skeleton";
import { Toaster as Sonner, type ToasterProps } from "sonner";
import {
  CircleCheckIcon,
  InfoIcon,
  TriangleAlertIcon,
  OctagonXIcon,
} from "lucide-react";
export function Toaster(props: ToasterProps) {
  return (
    <Sonner
      theme="light"
      className="toaster group"
      position="bottom-center"
      offset={{ bottom: "calc(24px + var(--toast-nav, 0px))" }}
      mobileOffset={{
        bottom: "calc(76px + env(safe-area-inset-bottom))",
        left: 16,
        right: 16,
      }}
      duration={2200}
      icons={{
        success: <CircleCheckIcon className="size-4 text-success-foreground" />,
        info: <InfoIcon className="size-4 text-primary" />,
        warning: <TriangleAlertIcon className="size-4 text-action" />,
        error: <OctagonXIcon className="size-4 text-destructive" />,
        loading: <Skeleton className="size-4 rounded-full" />,
      }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "var(--radius)",
          fontFamily: "inherit",
        } as React.CSSProperties
      }
      {...props}
    />
  );
}
