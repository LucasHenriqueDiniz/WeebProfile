import { Link } from "@/i18n/navigation"
import { cn } from "@/lib/utils"

interface LogoTagProps {
  /** The colour of the outline. */
  ink?: string
  /** Two letters on a narrow phone. */
  compact?: boolean
}

/** The site's name on a tilted tag, with Sora leaning out of it. */
export function LogoTag({ ink = "border-foreground", compact }: LogoTagProps) {
  return (
    <span className="group relative flex min-h-11 flex-none items-center pl-5">
      <img
        src="/sora/sora-head.webp"
        alt=""
        width={36}
        height={36}
        className="absolute -left-1 top-1/2 z-10 h-9 w-9 -translate-y-1/2 object-contain drop-shadow-[2px_2px_0_rgba(20,20,43,0.9)] transition-transform group-hover:-rotate-12"
      />
      <span
        className={cn(
          "-rotate-2 rounded-[10px] border-2 bg-cyan-300 py-0.5 pl-5 pr-2.5 font-logo text-base font-extrabold tracking-tight text-[#14142b] shadow-ledge-sm transition-transform group-hover:rotate-0",
          ink
        )}
      >
        <span className={compact ? "hidden min-[400px]:inline" : undefined}>WeebProfile</span>
        {compact && <span className="min-[400px]:hidden">WP</span>}
      </span>
    </span>
  )
}

export function Logo({ href, ...tag }: LogoTagProps & { href: string }) {
  return (
    <Link href={href} aria-label="WeebProfile" className="flex-none rounded-xl">
      <LogoTag {...tag} />
    </Link>
  )
}
