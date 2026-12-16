"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Old private links land here; Daily opens without one now. */
export default function OpenRedirect() {
  const router = useRouter();
  useEffect(() => router.replace("/habits"), [router]);
  return null;
}
