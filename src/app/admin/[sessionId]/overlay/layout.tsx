import type { ReactNode } from "react";
import "./overlay.css";

/**
 * OBS Browser Source 用の透過レイアウト。
 * RootLayout の body 背景色を打ち消すため、このサブツリーだけ transparent を強制する。
 */
export default function OverlayLayout({ children }: { children: ReactNode }) {
  return <div className="bukai-overlay-shell">{children}</div>;
}
