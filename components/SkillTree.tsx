import Link from "next/link";
import { stepStates } from "@/lib/practice";
import type { Skill } from "@/lib/skills";

const W = 360;
const GAP = 92;

// One branch per skill, one leaf per step: an outline until it's tried, pale while growing, full once it has taken root.
export default function SkillTree({ skills }: { skills: Skill[] }) {
  const height = 90 + skills.length * GAP;
  return (
    <div className="tree" style={{ aspectRatio: `${W} / ${height}` }}>
      <svg viewBox={`0 0 ${W} ${height}`} aria-hidden="true">
        <path d={`M180 ${height} C 174 ${height * 0.66}, 188 ${height * 0.33}, 180 34`} className="trunk" />
        {skills.map((skill, i) => {
          const side = i % 2 ? 1 : -1;
          const y = height - 70 - i * GAP;
          const states = stepStates(skill.steps);
          const point = (t: number) => ({ x: 180 + side * 158 * t, y: y - 46 * t * (2 - t) + 6 * t });
          const mid = point(0.5);
          const end = point(1);
          return (
            <g key={skill.id}>
              <path d={`M180 ${y} Q ${mid.x} ${mid.y - 14} ${end.x} ${end.y}`} className="branch" />
              {states.map((state, n) => {
                const p = point(0.24 + (0.74 * (n + 1)) / (states.length + 0.4));
                const up = n % 2 ? 1 : -1;
                return (
                  <path
                    key={skill.steps[n].id}
                    className={`leaf ${state}`}
                    d="M0 0 C 5 -12, 17 -15, 25 -11 C 22 -1, 11 6, 0 0 Z"
                    transform={`translate(${p.x} ${p.y - 3}) scale(${side} ${-up}) rotate(-18)`}
                  />
                );
              })}
            </g>
          );
        })}
      </svg>
      {skills.map((skill, i) => {
        const rooted = stepStates(skill.steps).filter((s) => s === "rooted").length;
        return (
          <Link
            key={skill.id}
            href={`/practice/${skill.id}`}
            className={`tree-label ${i % 2 ? "right" : "left"}`}
            style={{ top: `${((height - 74 - i * GAP) / height) * 100}%` }}
          >
            <strong>{skill.name}</strong>
            <span>
              {rooted} of {skill.steps.length} rooted
            </span>
          </Link>
        );
      })}
    </div>
  );
}
