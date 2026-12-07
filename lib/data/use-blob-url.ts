"use client";
import { useEffect, useState } from "react";
import { getFile } from "./files";

/** Object URL for a stored file, or null while loading / when missing. Pass `version` to force a reload. */
export function useBlobUrl(fileId: string | null | undefined, version = 0): string | null {
  const key = fileId ? `${fileId}:${version}` : "";
  const [loaded, setLoaded] = useState<{ key: string; url: string } | null>(null);
  useEffect(() => {
    if (!fileId) return;
    let url: string | null = null;
    let cancelled = false;
    getFile(fileId).then((b) => {
      if (cancelled || !b) return;
      url = URL.createObjectURL(b);
      setLoaded({ key, url });
    }).catch(() => undefined);
    // Revoke a moment later: an <img> that is still starting to load the old URL would otherwise log a failed request.
    return () => { cancelled = true; if (url) { const old = url; setTimeout(() => URL.revokeObjectURL(old), 1500); } };
  }, [fileId, key]);
  return loaded && loaded.key === key ? loaded.url : null;
}
