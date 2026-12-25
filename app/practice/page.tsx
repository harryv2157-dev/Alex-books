import Link from "next/link";
import { appleEnabled } from "@/lib/apple";
import { currentReader } from "@/lib/auth";
import { pickToday } from "@/lib/practice";
import { listSkills } from "@/lib/skills";
import PracticeLog from "@/components/PracticeLog";
import SignInButton from "@/components/SignInButton";
import SkillTree from "@/components/SkillTree";

export const dynamic = "force-dynamic";

export default async function PracticeHome() {
  const reader = await currentReader();
  if (!reader) {
    return (
      <section className="p-intro">
        <h1>You read the book. Now do something with it.</h1>
        <p>Pick a book you&rsquo;ve read and turn it into a skill: a few small things to try in real life, coming back until they feel natural.</p>
        <SignInButton callbackUrl="/practice" apple={appleEnabled()} />
      </section>
    );
  }
  const skills = await listSkills(reader.id);
  if (skills.length === 0) {
    return (
      <section className="p-intro">
        <h1>You read the book. Now do something with it.</h1>
        <p>Pick a book you&rsquo;ve read and turn it into a skill: a few small things to try in real life, coming back until they feel natural.</p>
        <Link href="/practice/new" className="btn btn-primary btn-lg">
          Choose a book
        </Link>
      </section>
    );
  }
  const today = pickToday(skills, Date.now());
  return (
    <>
      <section className="stack">
        <h1 className="page-title">{today.length ? "Try today" : "Nothing due today"}</h1>
        {today.length === 0 ? <p className="muted">Everything&rsquo;s had a recent go. Letting it settle is part of learning it.</p> : null}
        {today.map(({ skill, step }) => (
          <article key={step.id} className="card stack">
            <p className="muted small">
              <Link href={`/practice/${skill.id}`}>{skill.name}</Link>
              {step.minutes ? ` · about ${step.minutes} min` : ""}
            </p>
            <h2>{step.title}</h2>
            <p>{step.how}</p>
            <PracticeLog stepId={step.id} />
          </article>
        ))}
      </section>
      <section>
        <h2 className="tree-title">Your tree</h2>
        <SkillTree skills={skills} />
        <ul className="tree-key" aria-label="What the leaves mean">
          <li>
            <i className="new" /> not tried yet
          </li>
          <li>
            <i className="growing" /> growing
          </li>
          <li>
            <i className="rooted" /> rooted
          </li>
        </ul>
      </section>
      <Link href="/practice/new" className="btn">
        Grow a new skill
      </Link>
    </>
  );
}
