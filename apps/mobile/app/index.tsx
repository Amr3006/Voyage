import {
  client,
  initial,
  hint,
  edits,
  defaults,
  options,
  planHint,
} from "../../../packages/ai/chat";
import { fetch as nativeFetch } from "expo/fetch";
import { requireOptionalNativeModule } from "expo";
import { googleCredential, type GooglePicker } from "../src/google";
import { settings, disclosure } from "../../../packages/ai";
import {
  progress,
  markdown,
  type Inbox,
  type Entry as PlanEntry,
  type EntryKind,
} from "../../../packages/planning";
import { summary as routeSummary, type Mode } from "../../../packages/planning";
import {
  decimal,
  suggestions,
  parseAmount,
  type Settlement,
  type Balance,
  type Transfer,
  expenseForm,
  quotePath,
  type Quote,
  preview,
  categories,
  methods,
  balances,
  type Expense,
  type ExpenseForm,
} from "@voyage/money";
import { io, type Socket } from "socket.io-client";
import summit from "../assets/summit.jpg";
import ridge from "../assets/ridge.jpg";
import { Manrope_800ExtraBold as Display } from "@expo-google-fonts/manrope/800ExtraBold";
import { useEffect, useState, useRef, useReducer, useMemo } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  AppState,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  AccessibilityInfo,
  FlatList,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFonts } from "expo-font";
import { Fraunces_600SemiBold as Fraunces } from "@expo-google-fonts/fraunces/600SemiBold";
import { Manrope_600SemiBold as Manrope } from "@expo-google-fonts/manrope/600SemiBold";
import { IBMPlexMono_400Regular as Mono } from "@expo-google-fonts/ibm-plex-mono/400Regular";
import { useNetworkState } from "expo-network";
import * as secure from "expo-secure-store";
import { exportQueue, importQueue } from "../src/recovery.ts";
import {
  backupDatabaseSync,
  deleteDatabaseSync,
  openDatabaseSync,
} from "expo-sqlite";
import { drizzle } from "drizzle-orm/expo-sqlite";
import { v7 } from "uuid";
import { getRandomValues } from "expo-crypto";
import { can, paymentActions } from "@voyage/permissions";
import tokens from "../../../docs/05-design/design-tokens.json";
import { openStore, type Store, type Trip } from "../src/store.ts";
import {
  session,
  request,
  Unauthorized,
  compatible,
  statusLabel,
} from "../src/session.ts";
import manifest from "../app.json";
import { Atlas } from "../src/Atlas";

const picker = requireOptionalNativeModule<GooglePicker>("VoyageGoogle");
function pickGoogle(device: string) {
  if (!picker) throw Error("Google is unavailable.");
  return googleCredential(
    picker,
    Platform.OS,
    device,
    getRandomValues(new Uint8Array(32)),
  );
}
const c = tokens.color.light;
const uuid = () => v7({ random: getRandomValues(new Uint8Array(16)) });
const auth = session({
  ...secure,
  setItemAsync: (k, v) =>
    secure.setItemAsync(k, v, {
      keychainAccessible: secure.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    }),
});
const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: c.background },
  body: {
    gap: 14,
    padding: 20,
    width: "100%",
    maxWidth: 720,
    alignSelf: "center",
    paddingBottom: 64,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 8,
  },
  title: {
    fontFamily: "Display",
    letterSpacing: -1.35,
    fontSize: 34,
    color: c.primary,
  },
  heading: {
    fontFamily: "Display",
    letterSpacing: -0.65,
    fontSize: 22,
    color: c.primary,
  },
  text: { fontFamily: "Manrope", fontSize: 16, color: c.text },
  meta: {
    fontFamily: "Mono",
    fontSize: 13,
    lineHeight: 21,
    color: c.textMutedStrong,
  },
  button: {
    backgroundColor: c.primary,
    paddingHorizontal: 18,
    minHeight: 48,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  input: {
    fontFamily: "Manrope",
    fontSize: 16,
    color: c.text,
    backgroundColor: c.surface,
    minHeight: 48,
    borderWidth: 1,
    borderRadius: 10,
    borderColor: c.borderStrong,
    paddingHorizontal: 12,
  },
  card: {
    backgroundColor: c.surface,
    borderRadius: tokens.radius.lg,
    borderWidth: 1,
    borderColor: c.border,
    padding: 16,
    gap: 10,
  },
  pending: {
    fontFamily: "Mono",
    fontSize: 13,
    color: c.clayText,
    backgroundColor: "#FFF1E9",
    padding: 10,
    borderRadius: 8,
  },
  inset: { backgroundColor: c.surface2, borderRadius: 10, padding: 12, gap: 6 },
  label: { fontFamily: "Manrope", fontSize: 14, color: c.primary },
  tab: { flexGrow: 1, paddingHorizontal: 9, borderRadius: 8 },
  cover: { width: "100%", height: 164, borderRadius: 12 },
  money: { fontFamily: "Mono", fontSize: 17, color: c.primary },
  wordmark: { fontFamily: "Fraunces", fontSize: 26, color: c.primary },
});
function Button({
  label,
  act,
  quiet = false,
  selected,
  disabled = false,
}: {
  label: string;
  act: () => void;
  selected?: boolean;
  quiet?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={act}
      style={({ pressed }) => [
        s.button,
        quiet && { backgroundColor: c.surface2 },
        selected !== undefined && s.tab,
        (pressed || disabled) && { opacity: 0.65 },
      ]}
    >
      <Text
        style={[
          s.text,
          {
            fontFamily: "Display",
            fontSize: 15,
            textAlign: "center",
            color: quiet ? c.primary : c.onPrimary,
          },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}
function Field({
  label,
  value,
  change,
  secret = false,
}: {
  label: string;
  value: string;
  change: (v: string) => void;
  secret?: boolean;
}) {
  const [focused, focus] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput
        testID={
          "field-" + label.split(" · ")[0].replaceAll(" ", "-").toLowerCase()
        }
        multiline={label.startsWith("Markdown")}
        accessibilityLabel={label}
        keyboardType={
          /^(Payment amount|Amount) ·/.test(label) ? "decimal-pad" : "default"
        }
        style={[
          s.input,
          focused && { borderWidth: 2, borderColor: c.focusRing },
        ]}
        onFocus={() => focus(true)}
        onBlur={() => focus(false)}
        autoComplete={secret ? "password" : label === "Email" ? "email" : "off"}
        value={value}
        onChangeText={change}
        autoCapitalize="none"
        autoCorrect={false}
        secureTextEntry={secret}
      />
    </View>
  );
}
function Login({
  enter,
  notice,
}: {
  enter: (id: string, device: string) => void;
  notice: string;
}) {
  const [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [name, setName] = useState(""),
    [register, setRegister] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function submit() {
    if (
      register &&
      ([...password.replace(/ +/g, " ")].length < 12 ||
        [...password].length > 128 ||
        password
          .toLowerCase()
          .includes(email.trim().toLowerCase().split("@")[0]))
    ) {
      setError(
        "Use 12–128 characters and leave out the part of your email before @.",
      );
      return;
    }
    setBusy(true);
    try {
      const user = await auth.login(
        email,
        password,
        uuid(),
        Platform.OS,
        register ? name.trim() : undefined,
      );
      enter(user.id, user.deviceId);
    } catch {
      setError(
        register
          ? "Could not register. Check your email, choose an uncommon password and check the local connection."
          : "Could not sign in. Check your details and local connection.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
    >
      <View style={{ maxWidth: 720, width: "100%", alignSelf: "center" }}>
        <Image
          source={summit}
          accessible={false}
          style={{ width: "100%", height: undefined, aspectRatio: 1.95 }}
        />
      </View>
      <View style={[s.body, { gap: 16 }]}>
        <Text style={s.wordmark}>Voyage</Text>
        <Text accessibilityRole="header" style={s.title}>
          {register ? "Create an account" : "Welcome back"}
        </Text>
        <Text style={s.text}>
          {register
            ? "Plan your first trip and keep it handy offline."
            : "Sign in to keep your trips on this device."}
        </Text>
        {register && (
          <Field label="Display name" value={name} change={setName} />
        )}
        <Field label="Email" value={email} change={setEmail} />
        <Field label="Password" value={password} change={setPassword} secret />
        {register && (
          <Text style={s.meta}>
            Use 12–128 characters without your email username.
          </Text>
        )}
        {!!(error || notice) && (
          <Text accessibilityRole="alert" style={s.pending}>
            {error || notice}
          </Text>
        )}
        <Button
          label={busy ? "Connecting…" : register ? "Register" : "Sign in"}
          act={submit}
          disabled={busy || !email || !password || (register && !name.trim())}
        />
        {!register && picker && (
          <Button
            quiet
            label="Sign in with Google"
            disabled={busy}
            act={async () => {
              setBusy(true);
              setError("");
              try {
                const input = await pickGoogle(uuid());
                if (!input) return;
                const user = await auth.google(input);
                if (user) enter(user.id, user.deviceId);
              } catch {
                setError(
                  "Could not sign in with Google. For an existing email account, sign in with your password and link Google in privacy settings.",
                );
              } finally {
                setBusy(false);
              }
            }}
          />
        )}
        <Button
          quiet
          label={register ? "Back to sign in" : "Create account"}
          act={() => {
            setError("");
            setRegister(!register);
          }}
        />
      </View>
    </ScrollView>
  );
}
function Wizard({
  save,
  back,
}: {
  save: (v: Parameters<Store["createTrip"]>[0]) => void;
  back: () => void;
}) {
  const [draft, set] = useState({
    title: "",
    destinationName: "",
    startDate: "",
    endDate: "",
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
    baseCurrency: "USD",
  });
  const [error, fail] = useState(false);
  const labels = {
    title: "Trip title",
    destinationName: "Destination",
    startDate: "Start · YYYY-MM-DD",
    endDate: "End · YYYY-MM-DD",
    timezone: "Time zone · Area/City",
    baseCurrency: "Currency · ISO code",
  };
  return (
    <ScrollView
      automaticallyAdjustKeyboardInsets
      contentContainerStyle={s.body}
    >
      <Text style={s.meta}>TRIP DETAILS</Text>
      <Text accessibilityRole="header" style={s.title}>
        New journey
      </Text>
      <Text style={s.text}>
        You can plan offline. Dates and times follow the destination’s time
        zone.
      </Text>
      {(Object.keys(labels) as (keyof typeof labels)[]).map((k) => (
        <Field
          key={k}
          label={labels[k]}
          value={draft[k]}
          change={(v) =>
            set({ ...draft, [k]: k === "baseCurrency" ? v.toUpperCase() : v })
          }
        />
      ))}
      {error && (
        <Text accessibilityRole="alert" style={s.pending}>
          Could not save. Check all fields, dates within 180 days and available
          storage.
        </Text>
      )}
      <Button
        label="Create trip"
        act={() => {
          try {
            save(draft);
          } catch {
            fail(true);
          }
        }}
      />
      <Button quiet label="Cancel" act={back} />
    </ScrollView>
  );
}
function bucket(t: Trip) {
  if (t.archivedAt) return "Archived";
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: t.timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const today = ["year", "month", "day"]
    .map((k) => parts.find((p) => p.type === k)?.value)
    .join("-");
  return today < t.startDate
    ? "Upcoming"
    : today > t.endDate
      ? "Past"
      : "Ongoing";
}
function SettleUp({
  store,
  trip,
  rows,
  payments,
  update,
}: {
  store: Store;
  trip: Trip;
  rows: Balance[];
  payments: Settlement[];
  update: () => void;
}) {
  const people = store.detail(trip.id).members;
  const me = people.find((p) => p.userId === store.user)?.id;
  const others = people.filter((p) => p.id !== me && p.version);
  const write =
    !!me && !trip.archivedAt && can(trip.myRole, "settlement.write");
  const [form, set] = useState<{
    other: string;
    received: boolean;
    amount: string;
    date: string;
    currency: string;
    note: string;
    method: string;
  }>();
  const [error, fail] = useState(""),
    [limit, more] = useState(10);
  const name = (id: string) =>
    people.find((p) => p.id === id)?.displayName ??
    "Former member · " + id.slice(-8).toUpperCase();
  const summary = (p: Transfer) =>
    name(p.fromMemberId) +
    " → " +
    name(p.toMemberId) +
    " · " +
    decimal(p.amount.amountMinor, p.amount.currency) +
    " " +
    p.amount.currency;
  const plan = useMemo(() => suggestions(rows), [rows]);
  function open(p?: Transfer) {
    const received = p?.toMemberId === me;
    fail("");
    set({
      other: p ? (received ? p.fromMemberId : p.toMemberId) : others[0].id,
      received,
      amount: p ? decimal(p.amount.amountMinor, trip.baseCurrency) : "",
      currency: trip.baseCurrency,
      date: new Intl.DateTimeFormat("sv-SE", {
        timeZone: trip.timezone,
      }).format(new Date()),
      method: "",
      note: "",
    });
  }
  function run(action: () => void) {
    try {
      action();
      set(undefined);
      fail("");
      update();
    } catch (e) {
      fail(e instanceof Error ? e.message : "Unable to queue payment.");
    }
  }
  function confirm(title: string, description: string, action: () => void) {
    Alert.alert(title, description, [
      { text: "Go back", style: "cancel" },
      { text: title, onPress: () => run(action) },
    ]);
  }
  function save() {
    if (!me || !form) return;
    const { other, received, date, currency, method, note } = form;
    let amountMinor: number;
    try {
      amountMinor = parseAmount(form.amount, currency);
      if (!amountMinor) throw Error();
    } catch {
      fail("Enter a positive amount in " + currency + ".");
      return;
    }
    const input = {
      amountMinor,
      fromMemberId: received ? other : me,
      toMemberId: received ? me : other,
      settledOn: date,
      method,
      note,
    };
    const action = () => store.pay(trip.id, input, currency);
    if (received)
      confirm(
        "Confirm receipt",
        summary({ ...input, amount: { currency, amountMinor } }),
        action,
      );
    else run(action);
  }
  const ordered = [
    ...payments.filter((p) => p.status === "pending"),
    ...payments.filter((p) => p.status !== "pending"),
  ];
  return (
    <View style={s.card}>
      <Text accessibilityRole="header" style={s.heading}>
        Settle up
      </Text>
      {write && others.length > 0 && (
        <Button label="Record payment" act={() => open()} />
      )}
      {!form && !!error && (
        <Text accessibilityRole="alert" style={s.pending}>
          {error}
        </Text>
      )}
      {payments.some((p) => p.status === "pending") && (
        <Text style={s.meta}>
          Awaiting confirmation · Pending payments do not change balances. Check
          them before paying again.
        </Text>
      )}
      {ordered.slice(0, limit).map((p) => (
        <View style={s.card} key={p.id}>
          <Text style={s.text}>{summary(p)}</Text>
          <Text style={s.meta}>
            {p.settledOn} · {p.status}
            {p.pending ? " · Awaiting sync" : ""} {p.method} {p.note}
          </Text>
          {!trip.archivedAt &&
            !p.pending &&
            paymentActions(trip.myRole, me, p).map((d) => {
              const label =
                d === "confirm"
                  ? "Confirm receipt"
                  : d === "reject"
                    ? "Reject payment"
                    : "Cancel payment";
              return (
                <Button
                  quiet={d !== "confirm"}
                  key={d}
                  label={label}
                  act={() =>
                    confirm(label, summary(p), () =>
                      store.decide(trip.id, p, d),
                    )
                  }
                />
              );
            })}
        </View>
      ))}
      {ordered.length > limit && (
        <Button quiet label="More payments" act={() => more(limit + 10)} />
      )}
      <Text style={s.text}>
        {plan.transfers.length
          ? "Suggested payments"
          : payments.some((p) => p.status === "pending")
            ? "No outstanding balance"
            : "All settled"}
      </Text>
      {plan.algorithm === "greedy" && (
        <Text style={s.meta}>
          Large group · This plan may use extra payments.
        </Text>
      )}
      {plan.transfers.map((p, i) => (
        <View key={i} style={{ gap: 8 }}>
          <Text style={s.text}>{summary(p)}</Text>
          {write &&
            me &&
            [p.fromMemberId, p.toMemberId].includes(me) &&
            [p.fromMemberId, p.toMemberId].every((id) =>
              people.some((m) => m.id === id),
            ) &&
            !payments.some(
              (r) =>
                r.status === "pending" &&
                r.fromMemberId === p.fromMemberId &&
                r.toMemberId === p.toMemberId,
            ) && <Button quiet label="Use suggestion" act={() => open(p)} />}
        </View>
      ))}
      {form && write && (
        <Modal
          animationType="none"
          accessibilityViewIsModal
          presentationStyle="pageSheet"
          onRequestClose={() => set(undefined)}
        >
          <SafeAreaView style={{ flex: 1, backgroundColor: c.surface2 }}>
            <ScrollView
              contentContainerStyle={s.body}
              keyboardShouldPersistTaps="handled"
              automaticallyAdjustKeyboardInsets
            >
              <Text style={s.heading}>Record payment</Text>
              <Text style={s.text}>
                Only record money already exchanged. Voyage does not move funds.
              </Text>
              <View style={s.row}>
                <Button
                  label="I paid"
                  selected={!form.received}
                  quiet={form.received}
                  act={() => set({ ...form, received: false })}
                />
                <Button
                  label="I received"
                  selected={!!form.received}
                  quiet={!form.received}
                  act={() => set({ ...form, received: true })}
                />
              </View>
              <Text style={s.meta}>Other member</Text>
              {others.map((p) => (
                <Button
                  key={p.id}
                  label={p.displayName}
                  selected={!(form.other !== p.id)}
                  quiet={form.other !== p.id}
                  act={() => set({ ...form, other: p.id })}
                />
              ))}
              <Field
                label={"Payment amount · " + form.currency}
                value={form.amount}
                change={(amount) => set({ ...form, amount })}
              />
              <Field
                label="Payment date · YYYY-MM-DD"
                value={form.date}
                change={(date) => set({ ...form, date })}
              />
              <Field
                label="Method (optional)"
                value={form.method}
                change={(method) => set({ ...form, method })}
              />
              <Field
                label="Payment note (optional)"
                value={form.note}
                change={(note) => set({ ...form, note })}
              />
              <Text style={s.meta}>
                {form.received
                  ? "Receipt updates balances after sync."
                  : "Balances update after the recipient confirms."}
              </Text>
              {!!error && (
                <Text accessibilityRole="alert" style={s.pending}>
                  {error}
                </Text>
              )}
              <Button label="Save payment" act={save} />
              <Button label="Close" quiet act={() => set(undefined)} />
            </ScrollView>
          </SafeAreaView>
        </Modal>
      )}
    </View>
  );
}

function ExpenseBook({
  store,
  trip,
  update,
}: {
  store: Store;
  trip: Trip;
  update: () => void;
}) {
  const people = store.detail(trip.id).members,
    currency = trip.baseCurrency,
    rows = store.expenses(trip.id),
    write = !trip.archivedAt && can(trip.myRole, "expense.write");
  const [editor, setEditor] = useState<{ form: ExpenseForm; old?: Expense }>(),
    [error, fail] = useState(""),
    [limit, show] = useState(25);
  const name = (id: string) =>
    people.find((p) => p.id === id)?.displayName ??
    "Former member · " + id.slice(-8).toUpperCase();
  const money = (n: number) => decimal(n, currency) + " " + currency;
  function open(old?: Expense) {
    fail("");
    setEditor({
      old,
      form: expenseForm(
        people.map((p) => p.id),
        currency,
        trip.startDate,
        old,
      ),
    });
  }
  const [suggestion, setSuggestion] = useState<{
    path: string;
    message: string;
  }>();
  const quote = editor ? quotePath(editor.form) : "";
  const hint = quote && quote === suggestion?.path ? suggestion.message : "";
  async function lookup() {
    setSuggestion({ path: quote, message: "Checking local rates…" });
    try {
      const value = await auth.authenticated<Quote>(quote);
      setSuggestion({
        path: quote,
        message:
          "Suggested rate " +
          value.rate +
          " · " +
          value.source +
          " · " +
          value.date +
          ". Enter the rate to confirm.",
      });
    } catch {
      setSuggestion({
        path: quote,
        message: "No suggestion available. Enter a manual rate.",
      });
    }
  }
  const form = editor?.form,
    result =
      form &&
      preview(
        form,
        currency,
        people.map((p) => p.id),
      );
  function change(patch: Partial<ExpenseForm>) {
    if (editor) setEditor({ ...editor, form: { ...editor.form, ...patch } });
  }
  function run(fn: () => void) {
    try {
      fn();
      fail("");
      setEditor(undefined);
      update();
    } catch (e) {
      fail(e instanceof Error ? e.message : "Could not save this expense.");
    }
  }
  const payments = store.settlements(trip.id),
    report = balances(
      currency,
      people.map((p) => p.id),
      rows,
      payments,
    );
  const peak = Math.max(1, ...report.map((b) => Math.abs(b.net.amountMinor)));
  const visible = rows.filter((e) => !e.deletedAt || write);
  return (
    <>
      {write && !editor && <Button label="Add expense" act={() => open()} />}
      {!!error && (
        <Text accessibilityRole="alert" style={s.pending}>
          {error}
        </Text>
      )}
      {write && form && (
        <View style={s.card}>
          <Text style={s.heading}>
            {editor.old ? "Edit expense" : "New expense"}
          </Text>
          <Field
            label="Expense title"
            value={form.title}
            change={(title) => change({ title })}
          />
          <Field
            label="Expense currency"
            value={form.unit}
            change={(unit) => change({ unit: unit.toUpperCase(), rate: "" })}
          />
          {form.unit !== currency && (
            <Field
              label={"Confirm manual rate · " + currency + " per " + form.unit}
              value={form.rate}
              change={(rate) => change({ rate })}
            />
          )}
          {!!quote && (
            <>
              <Button quiet label="Check local rate" act={lookup} />
              <Text style={s.meta} accessibilityLiveRegion="polite">
                {hint}
              </Text>
            </>
          )}
          {form.unit !== currency && !!result?.parts && (
            <Text style={s.money}>
              Converted total ·{" "}
              {money(result.parts.reduce((n, p) => n + p.baseShareMinor, 0))}
            </Text>
          )}
          <Field
            label={"Amount · " + form.unit}
            value={form.amount}
            change={(amount) => change({ amount })}
          />
          <Field
            label="Date · YYYY-MM-DD"
            value={form.expenseDate}
            change={(expenseDate) => change({ expenseDate })}
          />
          <Text style={s.meta}>Category</Text>
          <View style={s.row}>
            {categories.map((category) => (
              <Button
                key={category}
                label={category}
                selected={!(category !== form.category)}
                quiet={category !== form.category}
                act={() => change({ category })}
              />
            ))}
          </View>
          <Text style={s.meta}>Paid by</Text>
          <View style={s.row}>
            {people.map((p) => (
              <Button
                key={p.id}
                label={p.displayName}
                selected={!(p.id !== form.paidByMemberId)}
                quiet={p.id !== form.paidByMemberId}
                act={() => change({ paidByMemberId: p.id })}
              />
            ))}
          </View>
          <Text style={s.meta}>Split method</Text>
          <View style={s.row}>
            {methods.map((splitMethod) => (
              <Button
                key={splitMethod}
                label={splitMethod}
                selected={!(form.splitMethod !== splitMethod)}
                quiet={form.splitMethod !== splitMethod}
                act={() =>
                  change({
                    splitMethod,
                    values: Object.fromEntries(
                      people
                        .filter((p) => form.values[p.id] !== undefined)
                        .map((p) => [
                          p.id,
                          splitMethod === "shares" ? "1" : "",
                        ]),
                    ),
                  })
                }
              />
            ))}
          </View>
          <Text style={s.meta}>Split between · Tap to include or exclude</Text>
          {people.map(({ id, displayName }) => {
            const value = form.values[id],
              part = result?.parts?.find((p) => p.memberId === id);
            const set = (v?: string) =>
              change({ values: { ...form.values, [id]: v } });
            return (
              <View key={id} style={{ gap: 6 }}>
                <Button
                  label={
                    (value !== undefined ? "✓ " : "") +
                    displayName +
                    (part ? " · " + money(part.baseShareMinor) : "")
                  }
                  selected={!(value === undefined)}
                  quiet={value === undefined}
                  act={() => set(value === undefined ? "1" : undefined)}
                />
                {value !== undefined && form.splitMethod !== "equal" && (
                  <Field
                    label={
                      displayName +
                      " · " +
                      (form.splitMethod === "exact"
                        ? form.unit
                        : form.splitMethod === "percent"
                          ? "%"
                          : "Shares")
                    }
                    value={value}
                    change={set}
                  />
                )}
              </View>
            );
          })}
          {result?.activeValues && (
            <Button
              quiet
              label="Remove former shares"
              act={() => change({ values: result.activeValues! })}
            />
          )}
          {!!form.amount && !!result?.error && (
            <Text style={s.pending}>{result.error}</Text>
          )}
          <Field
            label="Expense notes"
            value={form.notes}
            change={(notes) => change({ notes })}
          />
          <Button
            label="Save expense"
            disabled={!form.title.trim() || !result?.draft}
            act={() => {
              const draft = result?.draft;
              if (draft)
                run(() => store.saveExpense(trip.id, draft, editor.old));
            }}
          />
          <Button
            quiet
            label="Cancel"
            act={() => {
              setEditor(undefined);
              fail("");
            }}
          />
        </View>
      )}
      <Text accessibilityRole="header" style={s.heading}>
        Balances · {currency}
      </Text>
      {rows.some((e) => e.pending) && (
        <Text style={s.pending}>
          Local estimate · Check pending edits in Sync
        </Text>
      )}
      <Text style={s.meta}>
        A positive net means you’re owed money. A negative net means you owe
        money.
      </Text>
      {report.map((b) => (
        <View key={b.memberId} style={s.card}>
          <Text style={s.money}>
            {name(b.memberId)} · Net {b.net.amountMinor > 0 ? "+" : ""}
            {money(b.net.amountMinor)}
          </Text>
          <View
            style={{ height: 7, borderRadius: 4, backgroundColor: c.surface2 }}
          >
            <View
              style={{
                position: "absolute",
                height: 7,
                width: `${(50 * Math.abs(b.net.amountMinor)) / peak}%`,
                backgroundColor: b.net.amountMinor < 0 ? c.clayText : c.primary,
                ...(b.net.amountMinor < 0 ? { right: "50%" } : { left: "50%" }),
              }}
            />
          </View>
          <Text style={s.meta}>
            Paid {decimal(b.paid.amountMinor, currency)} · Owed{" "}
            {decimal(b.owed.amountMinor, currency)} · Settled{" "}
            {decimal(b.settled.amountMinor, currency)}
          </Text>
        </View>
      ))}
      {!editor && (
        <SettleUp
          store={store}
          trip={trip}
          rows={report}
          payments={payments}
          update={update}
        />
      )}
      <Text style={s.heading}>Expenses</Text>
      {!rows.some((e) => !e.deletedAt) && (
        <Text style={s.text}>No expenses yet.</Text>
      )}
      {visible.slice(0, limit).map((e) => (
        <View key={e.id} style={s.card}>
          <Text style={s.text}>
            {e.deletedAt
              ? "Deleted · " + (e.title ?? e.id.slice(-8))
              : e.title +
                " · " +
                money(e.baseAmount.amountMinor) +
                (e.amount.currency !== currency
                  ? " · " +
                    decimal(e.amount.amountMinor, e.amount.currency) +
                    " " +
                    e.amount.currency +
                    " × " +
                    e.fxRate
                  : "")}
          </Text>
          {!e.deletedAt && (
            <>
              <Text style={s.meta}>
                {e.expenseDate} · {e.category} · Paid by{" "}
                {name(e.paidByMemberId)}
              </Text>
              <Text style={s.text}>
                {e.splitMethod} ·{" "}
                {e.splits
                  .map((p) => name(p.memberId) + " " + money(p.baseShareMinor))
                  .join(", ")}
              </Text>
              {!!e.notes && <Text style={s.text}>{e.notes}</Text>}
            </>
          )}
          {e.pending ? (
            <Text style={s.pending}>Pending sync</Text>
          ) : (
            write &&
            !editor &&
            (e.deletedAt ? (
              <Button
                quiet
                label="Restore expense"
                act={() => run(() => store.changeExpense(trip.id, e.id, true))}
              />
            ) : (
              <View style={s.row}>
                <Button quiet label="Edit expense" act={() => open(e)} />
                <Button
                  quiet
                  label="Delete expense"
                  act={() =>
                    Alert.alert(
                      "Delete " + e.title + "?",
                      "You can restore it for 30 days.",
                      [
                        { text: "Cancel" },
                        {
                          text: "Delete",
                          style: "destructive",
                          onPress: () =>
                            run(() => store.changeExpense(trip.id, e.id)),
                        },
                      ],
                    )
                  }
                />
              </View>
            ))
          )}
        </View>
      ))}
      {visible.length > limit && (
        <Button quiet label="Show more expenses" act={() => show(limit + 25)} />
      )}
    </>
  );
}

function MobileNotebook({
  trip,
  store,
  write,
  update,
}: {
  trip: string;
  store: Store;
  write: boolean;
  update: () => void;
}) {
  const { notes, lists } = store.notebook(trip);
  const people = store.detail(trip).members.filter((m) => m.version > 0);
  const [draft, set] = useState<PlanEntry>({ id: "", version: 0 }),
    [title, name] = useState(""),
    [kind, choose] = useState("packing"),
    [error, fail] = useState(""),
    [fields, change] = useState<Record<string, string>>({});
  function save(
    type: EntryKind,
    patch: Partial<PlanEntry> | null,
    old?: PlanEntry,
  ) {
    try {
      store.saveEntry(trip, type, patch, old);
      update();
      fail("");
      return true;
    } catch (e) {
      fail((e as Error).message);
      return false;
    }
  }
  function remove(type: EntryKind, e: PlanEntry) {
    Alert.alert("Delete entry?", e.title ?? e.text, [
      { text: "Cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => save(type, null, e),
      },
    ]);
  }
  return (
    <View style={s.card}>
      <Text accessibilityRole="header" style={s.heading}>
        Trip notes
      </Text>
      {!!error && (
        <Text accessibilityRole="alert" style={s.pending}>
          {error}
        </Text>
      )}
      {write && (
        <>
          <Field
            label="Note title"
            value={draft.title ?? ""}
            change={(title) => set({ ...draft, title })}
          />
          <Field
            label="Markdown · headings, bold and bullets"
            value={draft.body ?? ""}
            change={(body) => set({ ...draft, body })}
          />
          <Button
            label={draft.id ? "Save note" : "Add note"}
            disabled={!draft.title?.trim()}
            act={() => {
              if (
                save(
                  "note",
                  { title: draft.title, body: draft.body ?? "" },
                  draft.id ? draft : undefined,
                )
              )
                set({ id: "", version: 0 });
            }}
          />
          {!!draft.id && (
            <Button
              quiet
              label="Cancel edit"
              act={() => set({ id: "", version: 0 })}
            />
          )}
        </>
      )}
      {!notes.length && <Text style={s.meta}>No notes yet.</Text>}
      {notes.map((n) => (
        <View key={n.id} style={s.inset}>
          <Text style={s.heading}>
            {n.pinned ? "Pinned · " : ""}
            {n.title} {n.pending ? "· Pending" : ""}
          </Text>
          {markdown(n.body ?? "").map((line, i) => (
            <Text style={s.text} key={i}>
              {line.parts.map((part, j) => (
                <Text
                  key={j}
                  style={part.bold || line.heading ? s.heading : s.text}
                >
                  {part.text}
                </Text>
              ))}
            </Text>
          ))}
          {write && (
            <View style={s.row}>
              <Button
                quiet
                label={n.pinned ? "Unpin" : "Pin"}
                act={() => save("note", { pinned: !n.pinned }, n)}
              />
              <Button quiet label="Edit note" act={() => set(n)} />
              <Button quiet label="Delete note" act={() => remove("note", n)} />
            </View>
          )}
        </View>
      ))}
      <Text accessibilityRole="header" style={s.heading}>
        Checklists
      </Text>
      {write && (
        <>
          <Field label="List title" value={title} change={name} />
          <View style={s.row}>
            {["packing", "todo", "custom"].map((k) => (
              <Button
                key={k}
                selected={kind === k}
                quiet={kind !== k}
                label={k}
                act={() => choose(k)}
              />
            ))}
          </View>
          <Button
            label="Create checklist"
            disabled={!title.trim()}
            act={() => {
              if (save("checklist", { title, kind })) name("");
            }}
          />
        </>
      )}
      {!lists.length && <Text style={s.meta}>No checklists yet.</Text>}
      {lists.map((l) => (
        <View key={l.id} style={s.inset}>
          <Text style={s.heading}>
            {l.title} · {l.kind} {l.pending ? "· Pending" : ""}
          </Text>
          <Text style={s.meta} accessibilityLiveRegion="polite">
            {progress(l.items)}
          </Text>
          {l.items.map((i) => (
            <View key={i.id} style={s.card}>
              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{
                  checked: !!i.isChecked,
                  disabled: !write,
                }}
                disabled={!write}
                style={{ minHeight: 48, justifyContent: "center" }}
                onPress={() =>
                  save("checklist_item", { isChecked: !i.isChecked }, i)
                }
              >
                <Text style={s.text}>
                  {i.isChecked ? "☑" : "☐"} {i.text}{" "}
                  {i.pending ? "· Pending" : ""}
                </Text>
              </Pressable>
              <Text style={s.meta}>
                Assigned to{" "}
                {i.assigneeMemberId
                  ? (people.find((p) => p.id === i.assigneeMemberId)
                      ?.displayName ?? "Former member")
                  : "nobody"}
              </Text>
              {write && (
                <View style={s.row}>
                  {people.map((p) => (
                    <Button
                      key={p.id}
                      quiet
                      label={
                        p.id === i.assigneeMemberId
                          ? "Unassign"
                          : "Assign to " + p.displayName
                      }
                      act={() =>
                        save(
                          "checklist_item",
                          {
                            assigneeMemberId:
                              p.id === i.assigneeMemberId ? null : p.id,
                          },
                          i,
                        )
                      }
                    />
                  ))}
                  <Button
                    quiet
                    label="Delete item"
                    act={() => remove("checklist_item", i)}
                  />
                </View>
              )}
            </View>
          ))}
          {write && (
            <>
              <Field
                label="New item"
                value={fields[l.id] ?? ""}
                change={(v) => change({ ...fields, [l.id]: v })}
              />
              <Button
                disabled={!fields[l.id]?.trim()}
                label="Add item"
                act={() => {
                  if (
                    save("checklist_item", {
                      text: fields[l.id],
                      checklistId: l.id,
                    })
                  )
                    change({ ...fields, [l.id]: "" });
                }}
              />
              <Button
                quiet
                label="Delete checklist"
                act={() => remove("checklist", l)}
              />
            </>
          )}
        </View>
      ))}
    </View>
  );
}
function MobileChat({
  trip,
  write,
  sync,
}: {
  trip: string;
  write: boolean;
  sync: () => void;
}) {
  const [state, set] = useState(initial),
    [text, type] = useState("");
  const [draft, patch] = useState(defaults);
  function togglePlace(id: string) {
    patch({
      ...draft,
      places: draft.places.includes(id)
        ? draft.places.filter((x) => x !== id)
        : [...draft.places, id],
    });
  }
  async function generate() {
    if (await chat.current?.generate(draft)) patch(defaults);
  }
  const chat = useRef<ReturnType<typeof client> | null>(null);
  const { isConnected } = useNetworkState();
  const latest = useRef(sync);
  useEffect(() => {
    latest.current = sync;
  }, [sync]);
  useEffect(() => {
    if (!isConnected) return;
    const session = client(
      trip,
      async (path, options) => {
        const access = await auth.token();
        const origin =
          process.env.EXPO_PUBLIC_VOYAGE_API_ORIGIN ?? "http://127.0.0.1:3000";
        return nativeFetch(origin + "/v1/" + path, {
          ...options,
          headers: { ...options.headers, Authorization: "Bearer " + access },
        });
      },
      uuid,
      set,
      () => latest.current(),
    );
    chat.current = session;
    void session.open();
    return () => session.close();
  }, [trip, isConnected]);
  if (!isConnected)
    return (
      <Text style={s.meta}>
        Reconnect to use the assistant. Messages and approvals are never queued.
      </Text>
    );
  const { busy, proposal } = state;
  return (
    <View style={{ gap: 12 }}>
      <Text style={s.heading} accessibilityRole="header">
        Trip assistant
      </Text>
      <Text style={s.text}>
        {hint} {write ? edits : "Read-only access."}
      </Text>
      <Button
        quiet
        disabled={busy}
        label={busy ? "Working…" : "Refresh chat"}
        act={() => void chat.current?.open(state.id)}
      />
      {!!state.notice && (
        <Text accessibilityLiveRegion="polite" style={s.text}>
          {state.notice}
        </Text>
      )}
      {state.ready && (
        <>
          <View style={s.row}>
            <Button
              quiet
              label="New chat"
              disabled={busy}
              act={() => void chat.current?.newChat()}
            />
            {state.id && (
              <Button
                quiet
                label="Delete chat"
                disabled={busy}
                act={() =>
                  Alert.alert(
                    "Delete private chat?",
                    "Its proposals will be removed. Approved edits will remain.",
                    [
                      { text: "Cancel", style: "cancel" },
                      {
                        text: "Delete",
                        style: "destructive",
                        onPress: () => void chat.current?.clear(),
                      },
                    ],
                  )
                }
              />
            )}
          </View>
          {state.threads.length > 1 &&
            state.threads.map((t, i) => (
              <Button
                key={t.id}
                quiet
                selected={t.id === state.id}
                label={
                  "Chat " +
                  (state.threads.length - i) +
                  " · " +
                  new Date(t.updatedAt).toLocaleString()
                }
                disabled={busy}
                act={() => void chat.current?.open(t.id)}
              />
            ))}
          {state.cursor && (
            <Button
              quiet
              label="Earlier messages"
              disabled={busy}
              act={() => void chat.current?.older()}
            />
          )}
          {state.messages.map((m) => (
            <View style={s.inset} key={m.id}>
              <Text style={s.label}>
                {m.role === "user" ? "You" : "Voyage"}
              </Text>
              {m.content.map((part, i) =>
                part.type === "text" ? (
                  <Text key={i} accessibilityLiveRegion="polite" style={s.text}>
                    {part.text}
                  </Text>
                ) : (
                  <Button
                    key={i}
                    quiet
                    label={"Source [" + i + "] · " + part.label}
                    act={() =>
                      Alert.alert(
                        "Itinerary source",
                        part.label + " · " + part.id,
                      )
                    }
                  />
                ),
              )}
              {m.proposalId && (
                <Button
                  quiet
                  label="Review proposal"
                  disabled={busy}
                  act={() => void chat.current?.review(m.proposalId!)}
                />
              )}
            </View>
          ))}
          {!!state.partial && (
            <Text accessible={false} style={s.text}>
              {state.partial}
            </Text>
          )}
          {proposal && (
            <View style={s.inset}>
              <Text style={s.heading}>
                Itinerary changes · {proposal.status.replaceAll("_", " ")}
              </Text>
              <Text style={s.meta}>
                Expires {new Date(proposal.expiresAt).toLocaleString()}
              </Text>
              {proposal.operations.map((o) => {
                const label =
                  (o.command === "item.delete" ? "Deletion · " : "") +
                  o.rationale +
                  (o.command === "item.create"
                    ? " " +
                      [o.args.title, o.args.dayDate, o.args.startTime].join(" ")
                    : "");
                const checked = state.selected.includes(o.opId);
                return proposal.status === "pending" && write ? (
                  <Pressable
                    key={o.opId}
                    accessibilityRole="checkbox"
                    accessibilityLabel={label}
                    accessibilityState={{ checked, disabled: busy }}
                    disabled={busy}
                    style={{ minHeight: 48, paddingVertical: 12 }}
                    onPress={() => chat.current?.toggle(o.opId)}
                  >
                    <Text style={s.label}>
                      {checked ? "☑ " : "☐ "}
                      {label}
                    </Text>
                  </Pressable>
                ) : (
                  <Text key={o.opId} style={s.text}>
                    {label}
                  </Text>
                );
              })}
              {proposal.status === "pending" && (
                <>
                  <Text style={s.meta}>
                    Only selected changes will apply. This decision closes the
                    proposal.
                  </Text>
                  {write && (
                    <Button
                      label="Approve selected"
                      disabled={busy || !state.selected.length}
                      act={() => void chat.current?.decide(false)}
                    />
                  )}
                  <Button
                    quiet
                    label="Reject proposal"
                    disabled={busy}
                    act={() => void chat.current?.decide(true)}
                  />
                </>
              )}
            </View>
          )}
          <Text style={s.meta}>
            Private for up to 90 days. Leave out personal and payment details.
          </Text>
          {write &&
            !state.paused &&
            (state.places ? (
              <View style={s.inset}>
                <Text accessibilityRole="header" style={s.heading}>
                  Plan with AI
                </Text>
                <Text style={s.text}>{planHint}</Text>
                <Field
                  label="Itinerary prompt"
                  value={draft.prompt}
                  change={(prompt) => patch({ ...draft, prompt })}
                />
                <Field
                  label="Dates · YYYY-MM-DD, comma separated or blank for all"
                  value={draft.dates}
                  change={(dates) => patch({ ...draft, dates })}
                />
                {(["pace", "budgetLevel", "mode"] as const).map((key) => (
                  <View key={key}>
                    <Text style={s.label}>
                      {
                        {
                          pace: "Pace",
                          budgetLevel: "Budget level",
                          mode: "Mode",
                        }[key]
                      }
                    </Text>
                    <View style={s.row}>
                      {options[key].map((x) => (
                        <Button
                          key={x}
                          selected={draft[key] === x}
                          quiet={draft[key] !== x}
                          disabled={busy}
                          label={
                            x === "fill_empty"
                              ? "Fill empty days"
                              : x[0].toUpperCase() + x.slice(1)
                          }
                          act={() => patch({ ...draft, [key]: x })}
                        />
                      ))}
                    </View>
                  </View>
                ))}
                {state.places.length > 0 && (
                  <Text style={s.label}>
                    Must include · up to six saved places
                  </Text>
                )}
                {state.places.map((p) => (
                  <Button
                    key={p.id}
                    label={p.name}
                    selected={draft.places.includes(p.id)}
                    quiet={!draft.places.includes(p.id)}
                    disabled={
                      busy ||
                      (!draft.places.includes(p.id) && draft.places.length >= 6)
                    }
                    act={() => togglePlace(p.id)}
                  />
                ))}
                <Text style={s.meta}>
                  Leave out personal and payment details. Review before adding
                  any stops.
                </Text>
                <Button
                  disabled={
                    busy || !draft.prompt.trim() || draft.prompt.length > 2000
                  }
                  label="Generate draft"
                  act={generate}
                />
                <Button
                  quiet
                  disabled={busy}
                  label="Cancel draft"
                  act={() => {
                    patch(defaults);
                    void chat.current?.open(state.id);
                  }}
                />
              </View>
            ) : (
              <Button
                disabled={busy}
                label="Plan with AI"
                act={() => void chat.current?.plan()}
              />
            ))}
          {state.paused ? (
            <Text style={s.meta}>{state.paused}</Text>
          ) : (
            !busy && (
              <Field label="Message assistant" value={text} change={type} />
            )
          )}
          <Button
            disabled={busy || !!state.paused || !text.trim()}
            label="Send message"
            act={async () => {
              if (await chat.current?.send(text.trim())) type("");
            }}
          />
        </>
      )}
    </View>
  );
}

function Plan({
  sync,
  revision,
  store,
  id,
  back,
  update,
}: {
  sync: () => void;
  revision: number;
  store: Store;
  id: string;
  back: () => void;
  update: () => void;
}) {
  const {
    trip: t,
    items,
    members,
    places,
  } = useMemo(() => store.detail(id), [store, id, revision]);
  const write = !t.archivedAt && can(t.myRole, "planner.write");
  const [expanded, expand] = useState(false);
  const [tab, setTab] = useState("Itinerary"),
    [title, setTitle] = useState(""),
    [day, setDay] = useState(""),
    [edit, setEdit] = useState(""),
    [error, setError] = useState("");
  const [lat, setLat] = useState(""),
    [lng, setLng] = useState("");
  const [notes, setNotes] = useState("");
  const originalTitle = useRef(""),
    original = useRef(""),
    editingVersion = useRef(0);
  const [ordering, order] = useState(false);
  const [picked, pick] = useState("");
  const [destination, setDestination] = useState("");
  const [message, announce] = useState("");
  const [holding, hold] = useState(false);
  const [drag, highlight] = useState("");
  const [target, mark] = useState("");
  const active = useRef("");
  const delay = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const cards = useRef(new Map<string, React.ComponentRef<typeof View>>());
  const bounds = useRef(new Map<string, [number, number]>());
  const originY = useRef(0);
  useEffect(() => () => clearTimeout(delay.current), []);
  function cancelDrag() {
    hold(false);
    clearTimeout(delay.current);
    active.current = "";
    highlight("");
    mark("");
  }
  function relocate(
    source: string,
    day: string | null,
    anchor?: string,
    after = false,
  ) {
    try {
      store.moveStop(id, source, day, anchor, after);
      const feedback =
        "Moved " +
        items.find((i) => i.id === source)?.title +
        " · " +
        (day ?? "Ideas");
      announce(feedback);
      AccessibilityInfo.announceForAccessibility(feedback);
      pick("");
      update();
    } catch {
      Alert.alert(
        "Move unavailable",
        "Check the trip dates and current order, then try again.",
      );
    }
  }
  function at(y: number) {
    for (const [key, [top, bottom]] of bounds.current)
      if (y >= top && y <= bottom) return key;
    return "";
  }
  function neighbour(source: string, key: string) {
    const item = items.find((i) => i.id === key);
    if (item && source !== key)
      relocate(
        source,
        item.dayDate,
        key,
        items.findIndex((i) => i.id === source) < items.indexOf(item),
      );
  }
  const [routeDay, setRouteDay] = useState(""),
    [mode, setMode] = useState<Mode>("walking");
  const dates = [
    ...new Set(
      items.flatMap((i) => (i.dayDate && i.lat != null ? [i.dayDate] : [])),
    ),
  ];
  const selectedDate = dates.includes(routeDay) ? routeDay : dates[0];
  const path = items.flatMap((i) =>
    i.dayDate === selectedDate && i.lat != null && i.lng != null
      ? [{ ...i, lat: i.lat, lng: i.lng, name: i.title }]
      : [],
  );
  const placesTab = tab === "Places";
  const list = useRef<FlatList>(null);
  function reset() {
    setTitle("");
    setDay("");
    setEdit("");
    setError("");
    setLat("");
    setLng("");
  }
  function save() {
    try {
      if (placesTab) {
        if (!lat.trim() || !lng.trim()) throw Error();
        store.savePlace(id, {
          name: title,
          lat: Number(lat),
          lng: Number(lng),
        });
      } else if (edit)
        store.rename(
          id,
          edit,
          title,
          notes === original.current ? undefined : notes,
          editingVersion.current,
          originalTitle.current,
        );
      else store.addStop(id, title, day.trim() || null);
      reset();
      update();
    } catch {
      setError(
        placesTab
          ? "Check the name and coordinates. Place not saved."
          : "Check the title and trip dates. Stop not saved.",
      );
    }
  }
  return (
    <FlatList
      ref={list}
      scrollEnabled={!holding}
      contentContainerStyle={s.body}
      automaticallyAdjustKeyboardInsets
      data={tab !== "Itinerary" ? [] : items}
      keyExtractor={(i) => i.id}
      ListHeaderComponent={
        <View style={{ gap: 12 }}>
          <View style={s.row}>
            <Button quiet label="All trips" act={back} />
            <Text style={s.meta}>
              {bucket(t)} · {t.myRole}
            </Text>
          </View>
          <Text accessibilityRole="header" style={s.title}>
            {t.title}
          </Text>
          <Text style={s.text}>
            {t.destinationName}
            {t.pending ? " · Pending" : ""}
          </Text>
          <Text style={s.meta}>
            {t.startDate} → {t.endDate}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded }}
            onPress={() => expand(!expanded)}
            style={[s.row, { minHeight: 44 }]}
          >
            <Text style={s.label}>Trip details · {t.baseCurrency}</Text>
            <Text style={s.label}>{expanded ? "Hide −" : "Show +"}</Text>
          </Pressable>
          {expanded && (
            <View style={s.inset}>
              <Text style={s.meta}>
                {t.timezone} · {t.baseCurrency}
              </Text>
              {!!t.description && <Text style={s.text}>{t.description}</Text>}
              <Text style={s.text}>
                {members
                  .map((m) => m.displayName + " (" + m.role + ")")
                  .join(", ")}
              </Text>
            </View>
          )}
          {!write && (
            <Text style={[s.meta, s.inset]}>
              {t.archivedAt
                ? "Archived · Read only"
                : "Viewer · You can review payments sent to you."}
            </Text>
          )}
          <View style={[s.row, { gap: 4 }]}>
            {[
              "Itinerary",
              "Places",
              "Expenses",
              "Notes & lists",
              "Assistant",
            ].map((v) => (
              <Button
                key={v}
                label={v}
                selected={tab === v}
                quiet={tab !== v}
                act={() => {
                  reset();
                  order(false);
                  pick("");
                  announce("");
                  cancelDrag();
                  setTab(v);
                }}
              />
            ))}
          </View>
          {placesTab && (
            <>
              <Text style={s.heading}>Day route · {selectedDate}</Text>
              <View style={s.row}>
                {dates.map((d) => (
                  <Button
                    key={d}
                    label={d}
                    quiet={selectedDate !== d}
                    act={() => setRouteDay(d)}
                  />
                ))}
              </View>
              <View style={s.row}>
                {(["walking", "cycling", "driving"] as const).map((m) => (
                  <Button
                    key={m}
                    label={m}
                    quiet={mode !== m}
                    act={() => setMode(m)}
                  />
                ))}
              </View>
              <Text style={s.meta}>
                {path.map((p) => p.title).join(" → ")}{" "}
                {routeSummary(path, mode)}
              </Text>
              <Atlas
                key={selectedDate}
                route={path}
                places={places}
                pick={
                  write
                    ? (x, y) => {
                        setLat(y.toFixed(6));
                        setLng(x.toFixed(6));
                      }
                    : undefined
                }
              />
              <Text style={s.meta}>
                Natural Earth · Regional map
                {write ? " · Hold to select or type coordinates" : ""}
              </Text>
            </>
          )}
          {write && tab === "Itinerary" && items.length > 0 && (
            <Button
              quiet
              label={ordering ? "Done reordering" : "Reorder stops"}
              act={() => {
                order(!ordering);
                pick("");
                announce("");
                reset();
              }}
            />
          )}
          {ordering && write && (
            <>
              <Text style={s.meta}>
                Hold Move and drag onto another stop, or tap Move for order and
                date options.
              </Text>
              {!!message && <Text style={s.text}>{message}</Text>}
            </>
          )}
          {ordering ? null : tab === "Assistant" ? (
            store.status().count || store.conflicts().length ? (
              <Text style={s.meta}>
                Sync pending changes and resolve conflicts before using the
                assistant.
              </Text>
            ) : (
              <MobileChat trip={id} write={write} sync={sync} />
            )
          ) : tab === "Notes & lists" ? (
            <MobileNotebook
              trip={id}
              write={write}
              store={store}
              update={update}
            />
          ) : tab === "Expenses" ? (
            <ExpenseBook key={id} store={store} trip={t} update={update} />
          ) : write ? (
            <>
              <Field
                label={placesTab ? "Place name" : "Stop title"}
                value={title}
                change={setTitle}
              />
              {edit && !placesTab && (
                <Field label="Notes" value={notes} change={setNotes} />
              )}
              {placesTab ? (
                <>
                  <Field label="Latitude" value={lat} change={setLat} />
                  <Field label="Longitude" value={lng} change={setLng} />
                </>
              ) : (
                !edit && (
                  <Field
                    label="YYYY-MM-DD · leave empty for Ideas"
                    value={day}
                    change={setDay}
                  />
                )
              )}
              {!!error && (
                <Text accessibilityRole="alert" style={s.pending}>
                  {error}
                </Text>
              )}
              <Button
                label={
                  placesTab ? "Save place" : edit ? "Save changes" : "Add stop"
                }
                act={save}
              />
              {!!edit && <Button quiet label="Cancel" act={reset} />}
            </>
          ) : null}
          {placesTab &&
            places.map((p) => (
              <View style={s.card} key={p.id}>
                <Text style={s.heading}>{p.name}</Text>
                <Text style={s.meta}>
                  {p.lat}, {p.lng}
                </Text>
                {[
                  p.category,
                  p.address,
                  p.openingHours,
                  p.phone,
                  p.website,
                  p.note,
                  p.tags?.join(" · "),
                ].map((value, index) =>
                  value ? (
                    <Text selectable key={index} style={s.text}>
                      {value}
                    </Text>
                  ) : null,
                )}
                {p.pending && <Text style={s.pending}>Pending</Text>}
              </View>
            ))}
          {tab !== "Assistant" &&
            tab !== "Expenses" &&
            !(placesTab ? places : items).length && (
              <Text style={s.text}>
                {placesTab ? "No saved places yet." : "No stops yet."}
              </Text>
            )}
        </View>
      }
      renderItem={({ item: i, index }) =>
        ordering && write ? (
          <View
            collapsable={false}
            ref={(node) => {
              if (node) cards.current.set(i.id, node);
              else cards.current.delete(i.id);
            }}
            style={[
              s.card,
              drag === i.id && { backgroundColor: c.surface2 },
              target === i.id &&
                drag !== target && { borderColor: c.focusRing, borderWidth: 2 },
            ]}
          >
            <View style={s.row}>
              <View style={{ flex: 1 }}>
                <Text style={s.meta}>{i.dayDate ?? "Ideas"}</Text>
                <Text style={s.text}>
                  {index + 1}. {i.title}
                </Text>
              </View>
              <View
                accessible
                accessibilityRole="button"
                accessibilityLabel={"Move " + i.title}
                accessibilityHint="Tap for move options or hold and drag onto another stop."
                onAccessibilityTap={() => {
                  pick(i.id);
                  setDestination(i.dayDate ?? "");
                }}
                style={{
                  padding: 14,
                  backgroundColor: c.surface2,
                  borderRadius: 10,
                }}
                onStartShouldSetResponder={() => true}
                onResponderGrant={(e) => {
                  hold(true);
                  originY.current = e.nativeEvent.pageY;
                  clearTimeout(delay.current);
                  bounds.current.clear();
                  cards.current.forEach((node, key) =>
                    node.measureInWindow((_x, y, _w, h) => {
                      if (h) bounds.current.set(key, [y, y + h]);
                    }),
                  );
                  delay.current = setTimeout(() => {
                    active.current = i.id;
                    highlight(i.id);
                    AccessibilityInfo.announceForAccessibility(
                      "Release over another stop to move " + i.title,
                    );
                  }, 320);
                }}
                onResponderTerminationRequest={() => !active.current}
                onResponderTerminate={cancelDrag}
                onResponderMove={(e) => {
                  const y = e.nativeEvent.pageY;
                  if (active.current) mark(at(y));
                  else if (Math.abs(y - originY.current) > 10)
                    clearTimeout(delay.current);
                }}
                onResponderRelease={(e) => {
                  const y = e.nativeEvent.pageY;
                  if (active.current) neighbour(i.id, at(y));
                  else if (Math.abs(y - originY.current) < 12) {
                    pick(picked === i.id ? "" : i.id);
                    setDestination(i.dayDate ?? "");
                  }
                  cancelDrag();
                }}
              >
                <Text style={[s.text, drag === i.id && { color: c.clayText }]}>
                  Move
                </Text>
              </View>
            </View>
            {picked === i.id && (
              <>
                <View style={s.row}>
                  <Button
                    quiet
                    label="Move up"
                    disabled={!index}
                    act={() => neighbour(i.id, items[index - 1].id)}
                  />
                  <Button
                    quiet
                    label="Move down"
                    disabled={index === items.length - 1}
                    act={() => neighbour(i.id, items[index + 1].id)}
                  />
                </View>
                <Field
                  label="Move to · YYYY-MM-DD or blank for Ideas"
                  value={destination}
                  change={setDestination}
                />
                <Button
                  label={destination.trim() ? "Move to day" : "Move to Ideas"}
                  act={() => relocate(i.id, destination.trim() || null)}
                />
              </>
            )}
          </View>
        ) : (
          <View style={s.card}>
            <Text style={s.meta}>
              {i.dayDate ?? "Ideas"} {i.outsideDates ? "· Outside dates" : ""}{" "}
              {i.startTime}
              {i.endTime ? " – " + i.endTime : ""} {i.itemType}
            </Text>
            <Text style={s.heading}>{i.title}</Text>
            {!!i.locationName && <Text style={s.text}>{i.locationName}</Text>}
            {i.lat != null && i.lng != null && (
              <Text style={s.meta}>
                {i.lat}, {i.lng}
              </Text>
            )}
            {!!i.durationMinutes && (
              <Text style={s.meta}>{i.durationMinutes} min</Text>
            )}
            {!!i.notes && <Text style={s.text}>{i.notes}</Text>}
            {i.pending && <Text style={s.pending}>Pending</Text>}
            {write && (
              <Button
                quiet
                label={"Edit " + i.title}
                act={() => {
                  setEdit(i.id);
                  setTitle(i.title);
                  originalTitle.current = i.title;
                  editingVersion.current = i.version;
                  original.current = i.notes ?? "";
                  setNotes(original.current);
                  list.current?.scrollToOffset({ offset: 0 });
                }}
              />
            )}
          </View>
        )
      }
    />
  );
}
function Decision({
  people,
  conflict,
  disabled,
  choose,
}: {
  people: { id: string; displayName: string }[];
  conflict: import("../src/replica.ts").Conflict;
  disabled: boolean;
  choose: (choice: string, patch?: object) => void;
}) {
  const [merged, setMerged] = useState("");
  const { clientPatch, serverState } = conflict;
  const field = conflict.conflictingFields[0];
  const text =
    !serverState.deletedAt &&
    ["title", "description", "notes", "note", "name", "body"].includes(field) &&
    typeof clientPatch[field] === "string";
  const member = (id: string) =>
    people.find((p) => p.id === id)?.displayName ??
    "Former member · " + id.slice(-8).toUpperCase();
  const display = (key: string, state: Record<string, unknown>) => {
    const value = state[key];
    if (key === "paidByMemberId" && typeof value === "string")
      return member(value);
    const amount = (state.amount ?? serverState.amount) as
      Expense["amount"] | undefined;
    if (amount && key === "amount")
      return (
        decimal(amount.amountMinor, amount.currency) + " " + amount.currency
      );
    if (amount && key === "splits" && Array.isArray(value))
      return value
        .map((s) => {
          const n = s.shareMinor ?? s.amountMinor;
          const detail =
            n != null
              ? decimal(n, amount.currency) + " " + amount.currency
              : s.percentBps != null
                ? decimal(s.percentBps, "USD") + "%"
                : s.shares != null
                  ? s.shares + " shares"
                  : "equal";
          return member(s.memberId) + " · " + detail;
        })
        .join("\n");
    return typeof value === "string" ? value : (JSON.stringify(value) ?? "—");
  };
  return (
    <View style={s.card}>
      <Text style={s.heading}>
        {String(serverState.title ?? "Review changes")}
      </Text>
      {Object.keys(clientPatch).map((key) => (
        <View key={key} style={{ gap: 8 }}>
          <Text style={s.label}>{key.replace(/([A-Z])/g, " $1")}</Text>
          <View style={s.inset}>
            <Text style={s.meta}>MINE · ON THIS DEVICE</Text>
            <Text selectable style={s.text}>
              {display(key, clientPatch)}
            </Text>
          </View>
          <View style={[s.inset, { backgroundColor: c.background }]}>
            <Text style={s.meta}>THEIRS · ON THE SERVER</Text>
            <Text selectable style={s.text}>
              {display(key, serverState)}
            </Text>
          </View>
        </View>
      ))}
      {text && (
        <Field label={"Combine " + field} value={merged} change={setMerged} />
      )}
      {text && !!merged.trim() && (
        <Button
          label="Save combined text"
          disabled={disabled}
          act={() => choose("merged", { ...clientPatch, [field]: merged })}
        />
      )}
      <Button
        label={serverState.deletedAt ? "Restore with my changes" : "Keep mine"}
        disabled={disabled}
        act={() => choose("keep_mine")}
      />
      <Button
        quiet
        label={serverState.deletedAt ? "Keep deleted" : "Keep theirs"}
        disabled={disabled}
        act={() => choose("keep_theirs")}
      />
    </View>
  );
}
function Journal({
  store,
  leave,
}: {
  store: Store;
  leave: (msg: string) => void;
}) {
  const [revision, update] = useReducer((x) => x + 1, 0);
  const [page, show] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [reachable, setReachable] = useState(false);
  const [details, setDetails] = useState(false);
  const lock = useRef(false);
  const { isConnected } = useNetworkState();
  const socket = useRef<Socket | null>(null);
  const [notice, notify] = useState("");
  const [inbox, setInbox] = useState<Inbox>(() => store.cachedNotices()),
    [expandedInbox, expandInbox] = useState(false),
    [inboxError, inboxFail] = useState(false);
  const latestInbox = useRef(0);
  async function notices(mark?: string, cursor?: string) {
    const ticket = ++latestInbox.current;
    try {
      if (mark && mark !== "read-all") {
        store.markNotice(mark);
        setInbox(store.cachedNotices());
      }
      if (!isConnected) return;
      for (const { id } of store.pendingNotices()) {
        await auth.authenticated("notifications/" + id, undefined, "PATCH");
        store.confirmNotice(id);
      }
      if (mark === "read-all")
        await auth.authenticated("notifications/" + mark, {}, "POST");
      const page = await auth.authenticated<Inbox>(
        "notifications?limit=100" + (cursor ? "&cursor=" + cursor : ""),
      );
      if (ticket !== latestInbox.current) return;
      store.cacheNotices(page.data, !!cursor);
      setInbox(cursor ? { ...page, data: store.cachedNotices().data } : page);
      inboxFail(false);
    } catch {
      if (ticket === latestInbox.current) inboxFail(true);
    }
  }
  async function manageAi(action?: boolean | "check") {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      const state = await settings(auth.authenticated, action);
      Alert.alert("AI preferences", disclosure + "\n\n" + state.message, [
        { text: "Close", style: "cancel" },
        ...(state.ready
          ? [{ text: "Run local check", onPress: () => void manageAi("check") }]
          : []),
        {
          text: state.enabled ? "Turn AI off" : "Turn AI on",
          onPress: () => void manageAi(!state.enabled),
        },
      ]);
    } catch (e) {
      if (e instanceof Unauthorized)
        leave("Sign in again to manage your account.");
      else
        Alert.alert(
          "AI preferences",
          "Reconnect to check your current consent.",
        );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  async function privacy(action = "view") {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      if (action === "schedule")
        await auth.authenticated("users/me/deletion", {});
      if (action === "cancel")
        await auth.authenticated("users/me/deletion", undefined, "DELETE");
      if (action === "link") {
        const input = await pickGoogle(store.device);
        if (!input) return;
        await auth.google(input, true);
      }
      if (action === "unlink")
        await auth.authenticated("auth/identities/google", undefined, "DELETE");
      const me = await auth.authenticated<{
        deletionScheduledFor: string | null;
        linkedProviders: string[];
        hasPassword: boolean;
      }>("users/me");
      const due = me.deletionScheduledFor;
      Alert.alert(
        "Sign-in and privacy",
        due
          ? "Deletion scheduled for " + new Date(due).toLocaleString()
          : "Deletion erases personal data and solo trips after 14 days. Shared work remains anonymized. You can cancel during that period.",
        [
          { text: "Close", style: "cancel" },
          ...(picker && !due && !me.linkedProviders.includes("google")
            ? [{ text: "Link Google", onPress: () => void privacy("link") }]
            : []),
          ...(me.hasPassword && me.linkedProviders.includes("google")
            ? [{ text: "Unlink Google", onPress: () => void privacy("unlink") }]
            : []),
          {
            text: due ? "Cancel deletion" : "Schedule deletion",
            style: due ? "default" : "destructive",
            onPress: () => void privacy(due ? "cancel" : "schedule"),
          },
        ],
      );
    } catch (e) {
      if (e instanceof Unauthorized)
        leave("Sign in again to manage your account.");
      else
        Alert.alert(
          "Check account status",
          e instanceof Error && e.message.startsWith("Transfer")
            ? e.message
            : "Reconnect and reopen privacy to check the latest status.",
        );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  async function discover(force = false, decision?: () => Promise<void>) {
    if (lock.current || !isConnected) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const config = await request<{ minSupportedAppVersion: string }>(
        "meta/config",
      );
      setReachable(true);
      if (!compatible(manifest.expo.version, config.minSupportedAppVersion)) {
        setError("Update Voyage before connecting.");
        return;
      }
      if (decision) await decision();
      await auth.sync(
        store,
        (removed) => {
          if (removed) {
            latestInbox.current++;
            setInbox(store.cachedNotices());
            show((current) => (current === removed ? "" : current));
            notify("This trip is no longer available.");
          }
          update();
        },
        force,
      );
      await notices();
      const token = await auth.token();
      if (!socket.current?.connected) {
        socket.current?.disconnect();
        const origin =
          process.env.EXPO_PUBLIC_VOYAGE_API_ORIGIN ?? "http://127.0.0.1:3000";
        const live = io(origin + "/realtime", {
          auth: { token, deviceId: store.device },
          transports: ["websocket"],
          reconnection: false,
        });
        socket.current = live;
        live.on("notification.new", () => void notices());
        live.on("settlement.changed", (e) =>
          notify(
            e.status === "pending"
              ? "Payment awaiting your review."
              : "Payment " + e.status + ".",
          ),
        );
        for (const event of [
          "trip.changed",
          "member.changed",
          "access.revoked",
        ])
          live.on(event, () => void discover());
      }
      for (const tripId of Object.keys(store.cursors()).slice(0, 20))
        socket.current.emit("trip:join", { tripId }, () => {});
    } catch (e) {
      if (e instanceof Unauthorized)
        leave("Your session ended. Sign in again to reopen your local trips.");
      else {
        setReachable(false);
        setError("Sync interrupted. Your local changes are safe.");
      }
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  useEffect(() => {
    if (isConnected === false) {
      setReachable(false);
      setError("");
    } else if (isConnected) void discover(true);
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") void discover();
    });
    const timer = setInterval(() => {
      if (AppState.currentState === "active") void discover();
    }, 60000);
    return () => {
      sub.remove();
      clearInterval(timer);
      socket.current?.disconnect();
    };
  }, [isConnected]);
  const status = store.status();
  const conflicts = store.conflicts().length;
  useEffect(() => {
    if (!isConnected || !status.count || busy || status.count === status.errors)
      return;
    const timer = setTimeout(
      () => void discover(),
      Math.max(store.nextDelay(), error ? 4000 : 500),
    );
    return () => clearTimeout(timer);
  }, [status.count, status.errors, busy, isConnected, error]);
  const label =
    conflicts && !busy && !error && isConnected
      ? (conflicts === 1 ? "1 conflict" : conflicts + " conflicts") +
        " · Review changes"
      : statusLabel(
          isConnected !== false && (reachable || busy || !!error),
          busy,
          !!error,
          status,
        );
  useEffect(() => {
    if (Platform.OS === "ios")
      AccessibilityInfo.announceForAccessibility(label);
  }, [label]);
  const trips = store.trips().sort((a, b) => {
    const groups = ["Ongoing", "Upcoming", "Past", "Archived"];
    const group = groups.indexOf(bucket(a)) - groups.indexOf(bucket(b));
    return (
      group ||
      (bucket(a) === "Past" ? -1 : 1) * a.startDate.localeCompare(b.startDate)
    );
  });
  return (
    <>
      <View
        style={{
          paddingHorizontal: 20,
          paddingVertical: 4,
          backgroundColor: c.primary,
        }}
      >
        <Pressable
          accessibilityRole="button"
          testID="sync-details"
          accessibilityHint="Open sync details"
          style={[s.row, { minHeight: 44 }]}
          onPress={() => setDetails(true)}
        >
          <Text
            accessibilityLiveRegion="polite"
            style={[s.meta, { color: c.onPrimary }]}
          >
            {label}
          </Text>
          <Text style={[s.meta, { color: c.onPrimary }]}>Details ›</Text>
        </Pressable>
        <Modal
          visible={details}
          accessibilityViewIsModal
          transparent
          animationType="none"
          onRequestClose={() => setDetails(false)}
        >
          <SafeAreaView
            edges={["top", "left", "right"]}
            style={{
              flex: 1,
              justifyContent: "flex-end",
              backgroundColor: c.primary + "66",
            }}
          >
            <SafeAreaView
              edges={["bottom"]}
              style={{
                backgroundColor: c.surface,
                maxHeight: "100%",
                borderTopLeftRadius: tokens.radius.lg,
                borderTopRightRadius: tokens.radius.lg,
                overflow: "hidden",
              }}
            >
              <ScrollView
                contentContainerStyle={s.body}
                keyboardShouldPersistTaps="handled"
                automaticallyAdjustKeyboardInsets
              >
                <Text accessibilityRole="header" style={s.title}>
                  Sync details
                </Text>
                <Text style={s.text}>{label}</Text>
                <Text style={s.meta}>
                  {status.last
                    ? "Last trip check · " +
                      new Date(status.last).toLocaleString()
                    : "No completed trip check yet"}
                </Text>
                <Text style={s.text}>
                  Changes upload automatically when connected. Review any edits
                  that need a decision below.
                </Text>
                {!!error && (
                  <Text accessibilityRole="alert" style={s.pending}>
                    {error}
                  </Text>
                )}
                <Button
                  label={busy ? "Syncing…" : "Sync now"}
                  disabled={!isConnected || busy}
                  act={() => discover(true)}
                />
                {details &&
                  store.conflicts().map((row) => (
                    <Decision
                      key={row.id}
                      people={store.detail(row.tripId).members}
                      conflict={row}
                      disabled={!isConnected || busy}
                      choose={(choice, patch) =>
                        discover(false, async () => {
                          await auth.resolve(row.id, choice, patch);
                          store.invalidate(row.tripId);
                        })
                      }
                    />
                  ))}
                {details &&
                  store.failures().map((e) => (
                    <View key={e.op_id} style={s.card}>
                      <Text style={s.heading}>
                        {trips.find((t) => t.id === e.trip_id)?.title ??
                          "Unsynced change"}
                      </Text>
                      <Text style={s.text}>
                        {e.entity_type === "settlement" &&
                        [
                          "VERSION_CONFLICT",
                          "SETTLEMENT_INVALID_STATE",
                        ].includes(e.error_code ?? "")
                          ? "Payment already changed. Review the latest status in Expenses."
                          : e.error_code === "EXPIRED"
                            ? "This edit is over 30 days old. Copy it before discarding."
                            : e.error_code === "ENTITY_DELETED"
                              ? "This entry was deleted on another device."
                              : e.error_code === "FORBIDDEN"
                                ? "You no longer have permission to edit."
                                : "Could not save this change · " +
                                  e.error_code}
                      </Text>
                      {e.patch && (
                        <Text selectable style={s.meta}>
                          {Object.entries(JSON.parse(e.patch))
                            .filter(([k]) => k !== "id")
                            .map(([key, value]) => key + " · " + String(value))
                            .join("\n")}
                        </Text>
                      )}
                      {e.error_code === "ENTITY_DELETED" && e.patch && (
                        <Button
                          label="Restore with my changes"
                          disabled={busy}
                          act={() => {
                            store.discard(e.op_id, true);
                            update();
                            void discover(true);
                          }}
                        />
                      )}
                      <Button
                        quiet
                        label="Discard local change"
                        disabled={busy}
                        act={() =>
                          Alert.alert(
                            "Discard local change?",
                            e.entity_type === "trip"
                              ? "This also removes all dependent edits on this device."
                              : "This cannot be undone.",
                            [
                              { text: "Cancel" },
                              {
                                text: "Discard",
                                style: "destructive",
                                onPress: () => {
                                  store.discard(e.op_id);
                                  update();
                                  void discover();
                                },
                              },
                            ],
                          )
                        }
                      />
                    </View>
                  ))}
                {details &&
                  store.pendingByTrip().map((row) => (
                    <View key={row.id} style={s.card}>
                      <Text style={s.heading}>
                        {trips.find((t) => t.id === row.id)?.title}
                      </Text>
                      <Text style={s.pending}>{row.count} pending</Text>
                    </View>
                  ))}
                {!status.count && (
                  <Text style={s.meta}>No pending changes</Text>
                )}
                <Button label="Close" act={() => setDetails(false)} />
              </ScrollView>
            </SafeAreaView>
          </SafeAreaView>
        </Modal>
        {!!status.count && (
          <Text style={[s.meta, { color: c.onPrimary }]}>
            Saved on device ·{" "}
            {isConnected ? "Sync enabled" : "Waiting for connection"}
          </Text>
        )}
        {isConnected && !!error && (
          <Text style={[s.text, { color: c.onPrimary }]}>{error}</Text>
        )}
      </View>
      {!!notice && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={notice + " Dismiss"}
          style={{ padding: 14, backgroundColor: c.surface2 }}
          onPress={() => notify("")}
        >
          <Text accessibilityRole="alert" style={s.pending}>
            {notice} ×
          </Text>
        </Pressable>
      )}
      {page === "new" ? (
        <Wizard back={() => show("")} save={(v) => show(store.createTrip(v))} />
      ) : trips.some((t) => t.id === page) ? (
        <Plan
          key={page}
          sync={() => void discover(true)}
          revision={revision}
          store={store}
          id={page}
          update={update}
          back={() => show("")}
        />
      ) : (
        <ScrollView contentContainerStyle={s.body}>
          <View style={s.row}>
            <Text accessibilityRole="header" style={s.title}>
              Voyage
            </Text>
            <Button label="New trip" act={() => show("new")} />
          </View>
          <Button
            quiet
            label={"Notifications · " + (inbox?.unreadCount ?? "–") + " unread"}
            act={() => {
              if (!expandedInbox && isConnected) void notices();
              expandInbox(!expandedInbox);
            }}
          />
          {expandedInbox && (
            <View style={s.card}>
              {inboxError && (
                <Text accessibilityRole="alert" style={s.pending}>
                  Could not load notifications. Reconnect and try again.
                </Text>
              )}
              {!isConnected && (
                <Text style={s.meta}>
                  Saved notifications · individual reads sync on reconnect.
                </Text>
              )}
              {!inbox && (
                <Text style={s.meta}>
                  {isConnected
                    ? "Checking…"
                    : "Reconnect to view notifications."}
                </Text>
              )}
              {inbox && !inbox.data.length && (
                <Text style={s.text}>No notifications yet.</Text>
              )}
              {!!inbox?.unreadCount && (
                <Button
                  disabled={!isConnected}
                  label="Mark all as read"
                  act={() => void notices("read-all")}
                />
              )}
              {inbox?.data.map((n) => (
                <View key={n.id} style={s.inset}>
                  <Text style={s.text}>
                    {n.type.replaceAll("_", " ")} ·{" "}
                    {new Date(n.createdAt).toLocaleString()}
                  </Text>
                  {!!n.pending && <Text style={s.meta}>Read · pending</Text>}
                  {!n.readAt && (
                    <Button
                      quiet
                      label="Mark as read"
                      act={() => void notices(n.id)}
                    />
                  )}
                </View>
              ))}
              {inbox?.page.nextCursor && (
                <Button
                  quiet
                  disabled={!isConnected}
                  label="Older notifications"
                  act={() =>
                    void notices(undefined, inbox.page.nextCursor ?? undefined)
                  }
                />
              )}
            </View>
          )}
          <Text style={s.meta}>YOUR TRIPS · {trips.length}</Text>
          {!trips.length && (
            <>
              <Image source={ridge} accessible={false} style={s.cover} />
              <Text style={s.heading}>Where to first?</Text>
            </>
          )}
          {!trips.length && (
            <Text style={s.text}>
              {busy
                ? "Checking for trips…"
                : "No trips on this device. Create one or load your trips while connected."}
            </Text>
          )}
          {trips.map((t, index) => (
            <Pressable
              accessibilityRole="button"
              style={({ pressed }) => [
                s.card,
                pressed && { backgroundColor: c.surface2 },
              ]}
              key={t.id}
              onPress={() => show(t.id)}
            >
              {index === 0 && (
                <Image source={ridge} accessible={false} style={s.cover} />
              )}
              <Text style={s.meta}>
                {bucket(t)} · {t.destinationName}
              </Text>
              <Text style={s.heading}>{t.title}</Text>
              <Text style={s.meta}>
                {t.startDate} → {t.endDate}
              </Text>
              {t.pending && <Text style={s.pending}>Pending</Text>}
            </Pressable>
          ))}
          <Text style={s.meta}>Open downloaded trips even when offline.</Text>
          <Button
            quiet
            label={busy ? "Checking…" : "Sync now"}
            disabled={busy || !isConnected}
            act={() => discover(true)}
          />
          <Button
            quiet
            label={
              isConnected
                ? "AI preferences"
                : "AI preferences · reconnect to manage"
            }
            disabled={busy || !isConnected}
            act={() => void manageAi()}
          />
          <Button
            quiet
            label="Sign-in and privacy"
            disabled={busy || !isConnected}
            act={() => void privacy()}
          />
          <Button
            quiet
            label="Sign out"
            disabled={busy}
            act={async () => {
              if (lock.current) return;
              lock.current = true;
              setBusy(true);
              try {
                leave(
                  (await auth.logout())
                    ? "Signed out."
                    : "Signed out locally. Server revocation was not confirmed.",
                );
              } catch {
                leave(
                  "Secure storage failed. Verify sign-out and revoke this session.",
                );
              }
            }}
          />
        </ScrollView>
      )}
    </>
  );
}
export default function Home() {
  const [fonts, fontError] = useFonts({ Fraunces, Mono, Manrope, Display });
  const [store, set] = useState<Store>(),
    [loading, load] = useState(true),
    [notice, msg] = useState("");
  const db = useRef<ReturnType<typeof openDatabaseSync> | null>(null);
  function leave(message: string) {
    set(undefined);
    msg(message);
    db.current?.closeSync();
    db.current = null;
  }
  function enter(id: string, device: string) {
    try {
      db.current = openDatabaseSync("voyage-" + id + ".db");
      const source = db.current;
      const open = () => openStore(drizzle(source), id, device, uuid);
      const check = source.getFirstSync<{ quick_check: string }>(
        "PRAGMA quick_check",
      );
      const version = source.getFirstSync<{ user_version: number }>(
        "PRAGMA user_version",
      )?.user_version;
      try {
        if (check?.quick_check !== "ok") throw Error("Integrity check failed");
        set(open());
      } catch (error) {
        if (
          version !== 1 &&
          version !== 2 &&
          version !== 3 &&
          check?.quick_check === "ok"
        )
          throw error;
        const bundle = exportQueue(drizzle(source), id);
        const name = "recovery-" + id + ".db";
        const recovery = openDatabaseSync(name);
        try {
          const target = drizzle(recovery);
          openStore(target, id, device, uuid);
          importQueue(target, id, bundle);
          if (
            recovery.getFirstSync<{ quick_check: string }>("PRAGMA quick_check")
              ?.quick_check !== "ok"
          )
            throw error;
          backupDatabaseSync({
            sourceDatabase: recovery,
            destDatabase: source,
          });
          set(open());
        } finally {
          recovery.closeSync();
          deleteDatabaseSync(name);
        }
      }
    } catch {
      leave(
        "Unable to open local storage. The existing database was retained.",
      );
    }
  }
  useEffect(() => {
    let active = true;
    auth
      .cached()
      .then((c) => {
        if (active && c) enter(c.id, c.deviceId);
      })
      .catch(() => msg("Secure storage unavailable."))
      .finally(() => load(false));
    return () => {
      active = false;
      db.current?.closeSync();
      db.current = null;
    };
  }, []);
  return (
    <SafeAreaView style={s.page}>
      {loading || (!fonts && !fontError) ? (
        <View
          style={[
            s.body,
            { flex: 1, justifyContent: "center", alignItems: "center" },
          ]}
        >
          <ActivityIndicator
            color={c.primary}
            accessibilityLabel="Opening Voyage"
          />
          <Text style={s.label}>Opening your journal…</Text>
        </View>
      ) : store ? (
        <Journal store={store} leave={leave} />
      ) : (
        <Login enter={enter} notice={notice} />
      )}
    </SafeAreaView>
  );
}
