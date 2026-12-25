import type { Book } from "@/lib/books";

export type CoverBook = Pick<Book, "id" | "title" | "author" | "has_cover" | "spine_color">;

// A book's cover photo, or a cloth binding with its title in gold when there isn't one. Sized by whatever holds it.
export default function Cover({ book, className = "" }: { book: CoverBook; className?: string }) {
  if (book.has_cover) return <img src={`/api/cover/${book.id}`} alt="" loading="lazy" className={`cover ${className}`} />;
  return (
    <span className={`cover cover-cloth ${className}`} style={{ backgroundColor: book.spine_color ?? "#5a3a24" }} aria-hidden="true">
      <span>
        <b>{book.title}</b>
        {book.author ? <i>{book.author}</i> : null}
      </span>
    </span>
  );
}
