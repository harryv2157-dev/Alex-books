import { View } from "react-native";
import { formatMinutes } from "../../lib/format";
import { call } from "../src/api";
import { Card, Loading, Page, Problem, Row, T, color } from "../src/ui";
import { useLoad } from "../src/useLoad";

export default function Stats() {
  const { data: s, error } = useLoad(() => call("stats"));
  if (!s) return error ? <Page><Problem>{error}</Problem></Page> : <Loading />;
  const most = Math.max(1, ...s.weeks.map((w) => w.pages));
  const facts: [string, string][] = [
    [String(s.booksFinished), "books finished"],
    [s.pages.toLocaleString(), "pages read"],
    [formatMinutes(s.minutes), "spent reading"],
    [s.minutes ? String(Math.round((s.timedPages / s.minutes) * 60)) : "–", "pages an hour"],
  ];
  return (
    <Page>
      <Card style={{ gap: 0 }}>
        {facts.map(([value, label], i) => (
          <Row key={label} style={{ justifyContent: "space-between", paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderTopColor: color.line }}>
            <T kind="muted">{label}</T>
            <T kind="heading">{value}</T>
          </Row>
        ))}
      </Card>
      <Card>
        <T kind="heading">Pages each week</T>
        <Row
          style={{ height: 120, alignItems: "flex-end", gap: 6 }}
          accessible
          accessibilityLabel={`Pages read in each of the last 12 weeks: ${s.weeks.map((w) => w.pages).join(", ")}`}
        >
          {s.weeks.map((w) => (
            <View key={w.start} style={{ flex: 1, height: Math.max(3, (w.pages / most) * 120), borderRadius: 4, backgroundColor: w.pages ? color.accent : color.line }} />
          ))}
        </Row>
        <T kind="small">Last 12 weeks. Your busiest had {most > 1 ? most : 0} pages.</T>
      </Card>
    </Page>
  );
}
