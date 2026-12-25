import Link from "next/link";

// A tappable row to another screen, with a little object from the shelf beside it.
export default function LinkRow({ href, title, about, art }: { href: string; title: string; about: string; art: string }) {
  return (
    <Link href={href} className="link-row">
      <img src={`/shelf/${art}.webp`} alt="" />
      <span>
        <strong>{title}</strong>
        <span className="muted small">{about}</span>
      </span>
    </Link>
  );
}
