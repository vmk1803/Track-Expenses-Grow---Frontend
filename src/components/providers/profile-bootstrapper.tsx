"use client";

import { useEffect, useRef } from "react";
import { rehydrateProfile } from "@/features/personalization/state/personalization-slice";
import { readStoredProfile } from "@/features/personalization/utils/personalization-storage";
import { useAppDispatch } from "@/lib/store/hooks";

/** Loads the saved personalization profile from localStorage once, on the client. */
export function ProfileBootstrapper() {
  const dispatch = useAppDispatch();
  const hasBootstrapped = useRef(false);

  useEffect(() => {
    if (hasBootstrapped.current) {
      return;
    }

    hasBootstrapped.current = true;
    dispatch(rehydrateProfile(readStoredProfile()));
  }, [dispatch]);

  return null;
}
