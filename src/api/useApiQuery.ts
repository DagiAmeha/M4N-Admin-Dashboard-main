import { useEffect, useState } from "react";
import api from "./axios";
import { apiErrorMessage, UserFacingError } from "./errors";

interface QueryResult<T> {
  path: string;
  revision: number;
  data?: T;
  error?: string;
}

async function fetchBody<T>(path: string, signal: AbortSignal) {
  const { data } = await api.get<T>(path, { signal });
  return data;
}

export default function useApiQuery<T>(
  path: string | null,
  failureMessage: string,
  fetchData: (path: string, signal: AbortSignal) => Promise<T> = fetchBody,
) {
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<QueryResult<T>>();

  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();

    async function load(path: string) {
      try {
        const data = await fetchData(path, controller.signal);
        if (!data || typeof data !== "object") {
          throw new UserFacingError(failureMessage);
        }
        if (!controller.signal.aborted) setResult({ path, revision, data });
      } catch (error) {
        if (!controller.signal.aborted) {
          setResult({ path, revision, error: apiErrorMessage(error, failureMessage) });
        }
      }
    }

    void load(path);
    return () => controller.abort();
  }, [path, revision, failureMessage, fetchData]);

  const current = result?.path === path ? result : undefined;
  const settled = current?.revision === revision;
  return {
    data: current?.data,
    error: settled ? current?.error : undefined,
    loading: Boolean(path && !settled),
    reload: () => setRevision((value) => value + 1),
  };
}
