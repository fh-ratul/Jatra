import Link from "next/link";
import { LogoMark } from "@/components/shared/logo";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 px-4 py-20 text-center">
      <LogoMark className="size-10" />
      <h1 className="text-3xl font-semibold">Off the map</h1>
      <p className="max-w-sm text-muted-foreground">
        This page doesn&apos;t exist, or it&apos;s a trip you&apos;re not a member of.
      </p>
      <Link href="/dashboard" className={buttonVariants({ variant: "outline" })}>
        Back to my trips
      </Link>
    </div>
  );
}
