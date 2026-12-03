"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import * as React from "react";

export function useModalParam(key: string): [
  string | null,
  (value: string) => void,
  () => void,
] {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const value = searchParams.get(key);

  const open = React.useCallback((nextValue: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set(key, nextValue);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }, [key, pathname, router, searchParams]);

  const close = React.useCallback(() => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete(key);
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }, [key, pathname, router, searchParams]);

  return [value, open, close];
}
