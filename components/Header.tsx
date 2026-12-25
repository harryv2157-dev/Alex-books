import Link from "next/link";
import type { Reader } from "@/lib/auth";
import HeaderMenu from "./HeaderMenu";
import Tabs from "./Tabs";
import { isAdmin } from "@/lib/admin";
import { isNoteEditor } from "@/lib/loveNote";

export default function Header({ reader }: { reader: Reader }) {
  return (
    <>
    <header className="header">
      <Link href="/" className="brand">
        Your Library
      </Link>
      <Tabs className="header-tabs" />
      <div className="header-right">
        <HeaderMenu
          name={reader.name}
          email={reader.email}
          image={reader.image}
          canEditNote={isNoteEditor(reader)}
          admin={isAdmin(reader)}
        />
      </div>
    </header>
    <Tabs className="tabbar" />
    </>
  );
}
