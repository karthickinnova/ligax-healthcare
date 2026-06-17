"use client";

import { createContext, useContext, useState } from "react";

interface CopilotContextValue {
  open: boolean;
  toggle: () => void;
  close: () => void;
}

const CopilotContext = createContext<CopilotContextValue>({
  open: false,
  toggle: () => {},
  close: () => {},
});

export function CopilotProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <CopilotContext.Provider
      value={{
        open,
        toggle: () => setOpen((v) => !v),
        close: () => setOpen(false),
      }}
    >
      {children}
    </CopilotContext.Provider>
  );
}

export function useCopilot() {
  return useContext(CopilotContext);
}
