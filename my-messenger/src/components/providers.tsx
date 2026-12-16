"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { messageEvent } from "@/lib/utils";
import { Toaster } from "./ui/toast";
import NextTopLoader from "nextjs-toploader";
import MessageImageDialog from "@/modules/messages/components/message-image-dialog";

type ProvidersProps = {
  children: React.ReactNode;
};

const SidebarContext = createContext<{
  isOpen: boolean;
  setIsOpen: React.Dispatch<React.SetStateAction<boolean>>;
}>({
  isOpen: false,
  setIsOpen: () => { },
});

const WS_URL = process.env.NEXT_PUBLIC_WS_URL ?? "ws://localhost:4000";

type WsListener = (data: any) => void;
type WsSend = <T>(event: string, data: T) => void;

const WsSendContext = createContext<WsSend>(() => { });

const wsListeners = new Map<string, Set<WsListener>>();

export function addWsListener(event: string, listener: WsListener) {
  const listeners = wsListeners.get(event) ?? new Set<WsListener>();

  wsListeners.set(event, listeners);
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

export function Providers({ children }: ProvidersProps) {
  const scriptProps =
    typeof window === "undefined"
      ? undefined
      : ({ type: "application/json" } as const);

  const [queryClient] = useState(() => new QueryClient({
    defaultOptions: {
      queries: {
        refetchOnWindowFocus: false,
      }
    }
  }));

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider
        enableSystem
        enableColorScheme
        defaultTheme="system"
        attribute="class"
        scriptProps={scriptProps}
      >
        <NextTopLoader showSpinner={false} />
        <WebSocketProvider>
          <Toaster>{children}</Toaster>
          <MessageImageDialog />
        </WebSocketProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export function SidebarProvider({ children }: ProvidersProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <SidebarContext.Provider value={{ isOpen, setIsOpen }}>
      {children}
    </SidebarContext.Provider>
  );
}

export const useSidebar = () => useContext(SidebarContext);

export function WebSocketProvider({ children }: ProvidersProps) {
  const socketRef = useRef<WebSocket | null>(null);
  const pending = useRef<string[]>([]);

  const send = useCallback<WsSend>((event, data) => {
    const payload = JSON.stringify({ event, data });
    const socket = socketRef.current;

    if (socket?.readyState === WebSocket.OPEN) {
      socket.send(payload);
      return;
    }

    if (pending.current.length >= 50) pending.current.shift();

    pending.current.push(payload);
  }, []);

  useEffect(() => {
    let disposed = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    function connect() {
      if (disposed) return;

      const socket = new WebSocket(WS_URL);
      socketRef.current = socket;

      socket.onopen = () => {
        const queued = pending.current;
        pending.current = [];

        queued.forEach((payload) => socket.send(payload));
      };

      socket.onmessage = (ev) => {
        const { event, data } = messageEvent(ev);

        wsListeners.get(event)?.forEach((listener) => listener(data));
      };

      socket.onclose = () => {
        if (socketRef.current === socket) socketRef.current = null;

        if (!disposed) timer = setTimeout(connect, 3000);
      };
    }

    connect();

    return () => {
      disposed = true;
      if (timer) clearTimeout(timer);
      pending.current = [];

      const socket = socketRef.current;
      socketRef.current = null;

      if (socket?.readyState === WebSocket.CONNECTING) {
        socket.onopen = () => socket.close();
      } else {
        socket?.close();
      }
    };
  }, []);

  return (
    <WsSendContext.Provider value={send}>{children}</WsSendContext.Provider>
  );
}

export function useWsSend() {
  return useContext(WsSendContext);
}

export function useWsEvent<T = any>(event: string, handler: (data: T) => void) {
  const handlerRef = useRef(handler);

  handlerRef.current = handler;

  useEffect(
    () => addWsListener(event, (data) => handlerRef.current(data)),
    [event],
  );
}

export function useWsEvents(events: string[], handler: () => void) {
  const handlerRef = useRef(handler);
  const key = events.join("|");

  handlerRef.current = handler;

  useEffect(() => {
    const list = key ? key.split("|") : [];

    const unsubscribes = list.map((event) =>
      addWsListener(event, () => handlerRef.current()),
    );

    return () => unsubscribes.forEach((off) => off());
  }, [key]);
}
