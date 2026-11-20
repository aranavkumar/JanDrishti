import { useCallback, useEffect, useRef, useState } from "react";
import type { Issue } from "./data";

export function newSubmissionId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, "0")).join("");
}

export async function request<T>(path = "", options?: RequestInit): Promise<T> {
  let response: Response;
  try { response = await fetch("/api/reports" + path, { cache:"no-store", ...options }); }
  catch { throw new Error("Could not reach the report service. Check your connection and try again."); }
  if (!response.headers.get("content-type")?.includes("application/json"))
    throw new Error("The report service is unavailable. Try again.");
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "Could not complete this request.");
  return result;
}

export function useReports(active: boolean) {
  const [issues, setIssues] = useState<Issue[]>([]);
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);
  const generation = useRef(0);
  const refresh = useCallback(async () => {
    const current = ++generation.current;
    try {
      const records = await request<Issue[]>();
      if (current === generation.current) { setIssues(records); setError(""); setLoaded(true); }
    } catch (err) {
      if (current === generation.current) setError((err as Error).message);
    }
  }, []);
  const remember = useCallback((issue: Issue) => {
    generation.current++;
    setIssues(previous => previous.some(item => item.id === issue.id)
      ? previous.map(item => item.id === issue.id ? issue : item) : [issue, ...previous]);
    void refresh();
  }, [refresh]);
  useEffect(() => {
    if (!active) return;
    void refresh();
    const poll = window.setInterval(() => { if (!document.hidden) void refresh(); }, 3000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(poll);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
      generation.current++;
    };
  }, [active, refresh]);
  return { issues, error, loaded, refresh, remember };
}
