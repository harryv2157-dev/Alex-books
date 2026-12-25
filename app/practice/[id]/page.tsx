import { notFound, redirect } from "next/navigation";
import { currentReader } from "@/lib/auth";
import { dueAt, stepStates } from "@/lib/practice";
import { listSkills } from "@/lib/skills";
import PracticeLog from "@/components/PracticeLog";
import SkillTools from "@/components/SkillTools";

export const dynamic = "force-dynamic";

const STATE = { locked: "Opens when the step before is getting there", new: "Not tried yet", growing: "Growing", rooted: "Rooted" };
const FELT = ["", "Awkward", "Getting there", "Natural"];

export default async function SkillPage({ params }: { params: Promise<{ id: string }> }) {
  const reader = await currentReader();
  if (!reader) redirect("/practice");
  const id = Number((await params).id);
  const [skill] = Number.isInteger(id) ? await listSkills(reader.id, id) : [];
  if (!skill) notFound();
  const states = stepStates(skill.steps);
  const now = Date.now();
  const tried = skill.steps.some((s) => s.practices.length);

  return (
    <>
      <div className="stack">
        <h1 className="page-title">{skill.name}</h1>
        {skill.source ? <p className="muted">From {skill.source}</p> : null}
        {skill.why ? <p>{skill.why}</p> : null}
      </div>
      <ol className="path">
        {skill.steps.map((step, i) => {
          const due = dueAt(states[i], step.practices);
          return (
            <li key={step.id} className={states[i]}>
              <h2>{step.title}</h2>
              <p className="muted small">
                {STATE[states[i]]}
                {states[i] !== "locked" && step.minutes ? ` · about ${step.minutes} min` : ""}
                {step.practices.length && due && due > now
                  ? ` · next around ${new Date(due).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}`
                  : ""}
              </p>
              {states[i] === "locked" ? null : (
                <>
                  <p>{step.how}</p>
                  {step.sign ? (
                    <p className="sign">
                      <b>Going well when:</b> {step.sign}
                    </p>
                  ) : null}
                  <PracticeLog stepId={step.id} />
                  {step.practices.length ? (
                    <details>
                      <summary>
                        {step.practices.length} {step.practices.length === 1 ? "try" : "tries"} so far
                      </summary>
                      <ul className="tries">
                        {[...step.practices].reverse().map((p) => (
                          <li key={p.id}>
                            <span className="small">
                              {new Date(p.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })} · {FELT[p.felt]}
                            </span>
                            {p.note ? <p>{p.note}</p> : null}
                          </li>
                        ))}
                      </ul>
                    </details>
                  ) : null}
                </>
              )}
            </li>
          );
        })}
      </ol>
      <SkillTools skillId={skill.id} name={skill.name} canGrow={tried} />
    </>
  );
}
