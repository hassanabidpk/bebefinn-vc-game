"use client";

import type { ReactNode } from "react";

interface IpadShellProps {
  children: ReactNode;
}

/** Scaled surface for games built around a fixed landscape stage. */
export function IpadShell({ children }: IpadShellProps) {
  return (
    <div className="page">
      <div className="ipad-scaler">
        <div className="ipad">
          <div className="ipad-screen">{children}</div>
        </div>
      </div>
    </div>
  );
}
