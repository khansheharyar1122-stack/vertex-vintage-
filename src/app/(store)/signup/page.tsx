import type { Metadata } from "next";
import { safeNext } from "@/lib/safe-next";
import { SignupForm } from "./SignupForm";

export const metadata: Metadata = { title: "Create an account", robots: { index: false } };

export default function SignupPage({ searchParams }: { searchParams: { next?: string } }) {
  return <SignupForm next={safeNext(searchParams.next)} />;
}
