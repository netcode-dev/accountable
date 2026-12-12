import { createContext, useCallback, useContext, useState, type ReactNode } from "react";

type Tone = "info" | "error";
type Notify = (message: string, tone?: Tone) => void;

const NoticeContext = createContext<Notify>(() => {});

export const useNotify = () => useContext(NoticeContext);

export function NoticeProvider({ children }: { children: ReactNode }) {
  const [notices, setNotices] = useState<{ id: number; message: string; tone: Tone }[]>([]);

  const notify = useCallback<Notify>((message, tone = "info") => {
    const id = Date.now() + Math.random();
    setNotices((all) => [...all, { id, message, tone }]);
    setTimeout(() => setNotices((all) => all.filter((n) => n.id !== id)), 6000);
  }, []);

  return (
    <NoticeContext.Provider value={notify}>
      {children}
      <div className="fixed right-5 bottom-5 z-50 flex max-w-sm flex-col gap-2">
        {notices.map((n) => (
          <p
            key={n.id}
            role={n.tone === "error" ? "alert" : "status"}
            className={`rounded-xl px-4 py-3 font-semibold ${n.tone === "error" ? "bg-raspberry text-on-raspberry" : "bg-cerulean text-on-cerulean"}`}
          >
            {n.message}
          </p>
        ))}
      </div>
    </NoticeContext.Provider>
  );
}
