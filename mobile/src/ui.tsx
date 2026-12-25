import { useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type PressableProps,
  type RefreshControlProps,
  type TextInputProps,
  type TextProps,
  type ViewProps,
} from "react-native";
import { coverSource, type Book } from "./api";

export const color = {
  bg: "#1f1712",
  raised: "#2f241c",
  line: "#4a3a2e",
  text: "#f3e9dc",
  muted: "#b8a692",
  accent: "#e3a857",
  onAccent: "#2a1a08",
  danger: "#e58570",
  paper: "#f8f1e4",
  ink: "#2c241c",
  inkMuted: "#6f604f",
  paperLine: "#dccdb2",
  mic: "#b8392c",
};
export const serif = { regular: "Fraunces_400Regular", bold: "Fraunces_600SemiBold", italic: "Fraunces_400Regular_Italic" };

type TProps = TextProps & { kind?: keyof typeof text; ink?: boolean };
export function T({ kind = "body", ink, style, ...rest }: TProps) {
  const onPaper = ink ? { color: kind === "muted" || kind === "small" ? color.inkMuted : color.ink } : null;
  return <Text {...rest} style={[text[kind], onPaper, style]} accessibilityRole={kind === "title" || kind === "heading" ? "header" : rest.accessibilityRole} />;
}

export function Button({
  label,
  tone = "plain",
  busy,
  disabled,
  style,
  ...rest
}: Omit<PressableProps, "style" | "children"> & {
  label: string;
  tone?: "plain" | "primary" | "danger" | "ink" | "quiet";
  busy?: boolean;
  style?: ViewProps["style"];
}) {
  const off = disabled || busy;
  const fg = { plain: color.text, primary: color.onAccent, danger: color.danger, ink: color.paper, quiet: color.accent }[tone];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: Boolean(off), busy }}
      disabled={off}
      {...rest}
      style={({ pressed }) => [s.button, s[tone], off && { opacity: 0.55 }, pressed && { opacity: 0.8 }, style]}
    >
      {busy ? <ActivityIndicator color={fg} size="small" /> : null}
      <Text style={[s.buttonText, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

export const Card = ({ style, ...rest }: ViewProps) => <View {...rest} style={[s.card, style]} />;
export const Paper = ({ style, ...rest }: ViewProps) => <View {...rest} style={[s.card, s.paper, style]} />;
export const Row = ({ style, ...rest }: ViewProps) => <View {...rest} style={[s.row, style]} />;

export function Field({ label, style, ...rest }: TextInputProps & { label: string }) {
  return (
    <View style={{ gap: 6 }}>
      <T kind="small">{label}</T>
      <TextInput accessibilityLabel={label} placeholderTextColor={color.muted} {...rest} style={[s.input, style]} />
    </View>
  );
}

export function Problem({ children }: { children: string | null }) {
  return children ? (
    <Text accessibilityLiveRegion="polite" style={{ color: color.danger, fontSize: 15, lineHeight: 21 }}>
      {children}
    </Text>
  ) : null;
}

export function Page({ children, refreshControl }: { children: React.ReactNode; refreshControl?: React.ReactElement<RefreshControlProps> }) {
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: color.bg }}
      contentContainerStyle={s.page}
      contentInsetAdjustmentBehavior="automatic"
      automaticallyAdjustKeyboardInsets
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="interactive"
      refreshControl={refreshControl}
    >
      {children}
    </ScrollView>
  );
}

export const Loading = () => (
  <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: color.bg, padding: 40 }}>
    <ActivityIndicator color={color.accent} />
  </View>
);

export function Cover({ book, width }: { book: Pick<Book, "id" | "title" | "has_cover" | "spine_color">; width: number }) {
  const [failed, setFailed] = useState(false);
  const box = { width, height: width * 1.5, borderRadius: 4, backgroundColor: book.spine_color ?? "#5a3a24" };
  if (book.has_cover && !failed) return <Image source={coverSource(book.id)} onError={() => setFailed(true)} style={box} accessibilityIgnoresInvertColors />;
  return (
    <View style={[box, { padding: 6, justifyContent: "center" }]}>
      {width >= 70 ? (
        <Text numberOfLines={5} style={{ fontFamily: serif.bold, color: color.paper, fontSize: 14, textAlign: "center" }}>
          {book.title}
        </Text>
      ) : null}
    </View>
  );
}

export function Stars({ value, onChange }: { value: number; onChange?: (n: number) => void }) {
  return (
    <Row
      style={{ gap: onChange ? 4 : 1 }}
      accessible={!onChange}
      accessibilityLabel={onChange ? undefined : `${value} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <Pressable
          key={n}
          disabled={!onChange}
          onPress={() => onChange?.(n)}
          accessibilityRole="button"
          accessibilityLabel={`${n} star${n === 1 ? "" : "s"}`}
          accessibilityState={{ selected: n <= value }}
          style={onChange ? { width: 44, height: 44, alignItems: "center", justifyContent: "center" } : null}
        >
          <Text style={{ fontSize: onChange ? 32 : 17, color: n <= value ? color.accent : color.line }}>★</Text>
        </Pressable>
      ))}
    </Row>
  );
}

const text = StyleSheet.create({
  title: { fontFamily: serif.bold, fontSize: 30, lineHeight: 36, color: color.text },
  heading: { fontFamily: serif.bold, fontSize: 21, lineHeight: 27, color: color.text },
  body: { fontSize: 17, lineHeight: 24, color: color.text },
  bold: { fontSize: 17, lineHeight: 24, color: color.text, fontWeight: "600" },
  reading: { fontFamily: serif.regular, fontSize: 18, lineHeight: 28, color: color.text },
  quote: { fontFamily: serif.italic, fontSize: 17, lineHeight: 26, color: color.text },
  muted: { fontSize: 16, lineHeight: 23, color: color.muted },
  small: { fontSize: 14, lineHeight: 19, color: color.muted },
});

const s = StyleSheet.create({
  page: { padding: 16, paddingBottom: 48, gap: 16 },
  card: { backgroundColor: color.raised, borderRadius: 16, padding: 18, gap: 12 },
  paper: { backgroundColor: color.paper },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  input: {
    backgroundColor: color.bg,
    borderColor: color.line,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 17,
    color: color.text,
  },
  button: { minHeight: 48, borderRadius: 12, paddingHorizontal: 18, paddingVertical: 10, flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center" },
  buttonText: { fontSize: 17, fontWeight: "600" },
  plain: { borderWidth: 1, borderColor: color.line },
  primary: { backgroundColor: color.accent },
  danger: { borderWidth: 1, borderColor: color.line },
  ink: { backgroundColor: color.ink },
  quiet: { paddingHorizontal: 0, alignSelf: "flex-start" },
});
