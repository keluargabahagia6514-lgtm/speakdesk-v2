"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function NewUnitPage() {
  const router = useRouter();

  useEffect(() => {
    // Redirect to edit page with "new" id
    router.replace("/units/new/edit");
  }, [router]);

  return null;
}
