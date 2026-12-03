import Link from "next/link";
import { Brand } from "@/components/brand";

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-card/40">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <div className="space-y-4">
          <Brand />
          <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
            The access layer for events. Invitations, RSVPs and verified entry in
            one calm workspace.
          </p>
          <p className="text-xs text-muted-foreground">
            Create. Invite. Confirm. Verify. Enter.
          </p>
        </div>
        <FooterColumn
          title="Product"
          links={[
            { href: "#how-it-works", label: "How it works" },
            { href: "#capabilities", label: "Capabilities" },
            { href: "#security", label: "Security" },
            { href: "/register", label: "Start free" },
          ]}
        />
        <FooterColumn
          title="Events"
          links={[
            { href: "#events", label: "Weddings" },
            { href: "#events", label: "Corporate" },
            { href: "#events", label: "Conferences" },
            { href: "#events", label: "Private dinners" },
          ]}
        />
        <FooterColumn
          title="Account"
          links={[
            { href: "/login", label: "Sign in" },
            { href: "/register", label: "Create account" },
            { href: "/forgot-password", label: "Reset password" },
            { href: "/credentials/recover", label: "Guest credentials" },
          ]}
        />
      </div>
      <div className="border-t border-border">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>&copy; {new Date().getFullYear()} Access. Built for the door.</p>
          <p>Guest invitations are shared manually. No guest account required.</p>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({
  title,
  links,
}: {
  title: string;
  links: { href: string; label: string }[];
}) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-foreground">
        {title}
      </p>
      <ul className="mt-4 space-y-2.5 text-sm text-muted-foreground">
        {links.map((link) => (
          <li key={`${title}-${link.label}`}>
            <Link href={link.href} className="transition-colors hover:text-foreground">
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
