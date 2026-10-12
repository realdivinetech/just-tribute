import type { ReactNode } from "react";
import { AlertCircle, CheckCircle2, Info } from "lucide-react";
import type { TributeStatus } from "../../lib/types";

export const STATUS_BADGE: Record<TributeStatus, string> = {
  pending: "bg-warn-bg text-warn",
  approved: "bg-ok-bg text-ok",
  rejected: "bg-danger-soft text-danger",
  archived: "bg-canvas text-ink-faint",
};

export function StatusBadge({ status }: { status: TributeStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[0.6875rem] font-semibold uppercase tracking-wide ${STATUS_BADGE[status]}`}
    >
      {status}
    </span>
  );
}

export function PageHeader(props: {
  title: string;
  eyebrow?: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {props.eyebrow && (
          <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-accent">
            {props.eyebrow}
          </p>
        )}
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink-strong sm:text-[1.75rem]">
          {props.title}
        </h1>
        {props.description && (
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-ink-soft">
            {props.description}
          </p>
        )}
      </div>
      {props.actions && <div className="shrink-0">{props.actions}</div>}
    </div>
  );
}

export function AlertBox(props: {
  tone: "error" | "ok" | "info";
  children: ReactNode;
  className?: string;
}) {
  const Icon =
    props.tone === "error" ? AlertCircle : props.tone === "ok" ? CheckCircle2 : Info;
  return (
    <div className={`admin-alert admin-alert-${props.tone} ${props.className ?? ""}`}>
      <Icon size={15} className="mt-0.5 shrink-0" aria-hidden />
      <div className="min-w-0">{props.children}</div>
    </div>
  );
}

export function LoadingRow({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-2.5 py-10 text-sm text-ink-soft">
      <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-accent border-t-transparent" />
      {label}
    </div>
  );
}

export function Field(props: {
  id: string;
  label: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={props.className}>
      <label htmlFor={props.id} className="admin-label">
        {props.label}
      </label>
      {props.children}
      {props.hint && <p className="admin-help">{props.hint}</p>}
    </div>
  );
}

export function TextInput(props: {
  id: string;
  label: string;
  hint?: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <Field id={props.id} label={props.label} hint={props.hint} className={props.className}>
      <input
        id={props.id}
        type={props.type ?? "text"}
        value={props.value}
        placeholder={props.placeholder}
        disabled={props.disabled}
        onChange={(e) => props.onChange(e.target.value)}
        className="admin-input"
      />
    </Field>
  );
}

export function SelectInput(props: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  className?: string;
}) {
  return (
    <Field id={props.id} label={props.label} className={props.className}>
      <select
        id={props.id}
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        className="admin-input"
      >
        {props.options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Field>
  );
}

export function NumberInput(props: {
  id: string;
  label: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  className?: string;
}) {
  return (
    <Field id={props.id} label={props.label} className={props.className}>
      <input
        id={props.id}
        type="number"
        value={props.value}
        min={props.min}
        max={props.max}
        step={props.step}
        onChange={(e) => {
          const parsed = Number(e.target.value);
          if (!Number.isNaN(parsed)) props.onChange(parsed);
        }}
        className="admin-input tabular-nums"
      />
    </Field>
  );
}

export function ToggleInput(props: {
  id: string;
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
  hint?: string;
}) {
  return (
    <label
      htmlFor={props.id}
      className="flex cursor-pointer items-start gap-3 rounded-lg border border-line px-3 py-2.5 transition hover:border-accent"
    >
      <input
        id={props.id}
        type="checkbox"
        checked={props.checked}
        disabled={props.disabled}
        onChange={(e) => props.onChange(e.target.checked)}
        className="mt-0.5 h-4 w-4 shrink-0 accent-[#5f7a57]"
      />
      <span className="min-w-0">
        <span className="block text-sm text-ink-strong">{props.label}</span>
        {props.hint && <span className="admin-help">{props.hint}</span>}
      </span>
    </label>
  );
}
