"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Loader2 } from "lucide-react";
import { Table, Td, StatusChip, fmtDate } from "@/components/admin/ui";
import { useAuth } from "@/lib/auth/AuthProvider";
import { cn } from "@/lib/utils/cn";

export interface AdminUserRow {
  uid: string;
  name: string;
  username: string;
  email: string;
  role: string;
  isAdmin: boolean;
  isCreator: boolean;
  banned: boolean;
  suspended: boolean;
  tier: string | null;
  createdAt?: number;
}

export function UsersTable({ rows, initialQuery }: { rows: AdminUserRow[]; initialQuery: string }) {
  const router = useRouter();
  const { user: me } = useAuth();
  const [q, setQ] = useState(initialQuery);
  const [openUid, setOpenUid] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [days, setDays] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function search(e: React.FormEvent) {
    e.preventDefault();
    router.push(q ? `/admin/users?q=${encodeURIComponent(q)}` : "/admin/users");
  }

  async function act(uid: string, action: string, extra: Record<string, unknown> = {}) {
    setBusy(`${uid}:${action}`);
    setError(null);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ uid, action, ...extra }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Something went wrong.");
      setOpenUid(null);
      setReason("");
      setDays("");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div>
      <form onSubmit={search} className="mb-4 flex max-w-sm items-center gap-2">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint" aria-hidden />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name, email, or handle"
            className="w-full rounded-xl border border-line bg-bg py-2 pl-9 pr-3 text-[0.85rem] text-ink placeholder:text-ink-faint focus:border-grove-500 focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="rounded-xl bg-grove-500 px-3.5 py-2 text-[0.82rem] font-semibold text-white hover:bg-grove-400"
        >
          Search
        </button>
      </form>

      {error && (
        <p className="mb-3 rounded-xl border border-danger/40 bg-danger/10 px-4 py-2.5 text-[0.85rem] text-danger">
          {error}
        </p>
      )}

      {rows.length === 0 ? (
        <p className="py-6 text-center text-[0.82rem] text-ink-faint">No users match.</p>
      ) : (
        <Table head={["User", "Role", "Status", "Joined", ""]}>
          {rows.map((u) => {
            const open = openUid === u.uid;
            const isSelf = me?.uid === u.uid;
            return (
              <UserRow
                key={u.uid}
                u={u}
                open={open}
                isSelf={isSelf}
                busy={busy}
                reason={reason}
                days={days}
                setReason={setReason}
                setDays={setDays}
                onToggle={() => {
                  setOpenUid(open ? null : u.uid);
                  setReason("");
                  setDays("");
                }}
                onAct={act}
              />
            );
          })}
        </Table>
      )}
    </div>
  );
}

function UserRow({
  u,
  open,
  isSelf,
  busy,
  reason,
  days,
  setReason,
  setDays,
  onToggle,
  onAct,
}: {
  u: AdminUserRow;
  open: boolean;
  isSelf: boolean;
  busy: string | null;
  reason: string;
  days: string;
  setReason: (v: string) => void;
  setDays: (v: string) => void;
  onToggle: () => void;
  onAct: (uid: string, action: string, extra?: Record<string, unknown>) => void;
}) {
  const status = u.banned ? "banned" : u.suspended ? "suspended" : "active";
  const working = (a: string) => busy === `${u.uid}:${a}`;
  const admin = u.role === "admin" || u.isAdmin;

  return (
    <>
      <tr className={cn(open && "bg-surface-hover/40")}>
        <Td>
          <div className="leading-tight">
            <p className="font-medium text-ink">
              {u.name || u.username || "(no name)"}
              {isSelf && <span className="ml-1.5 font-mono text-[0.62rem] uppercase text-ink-faint">you</span>}
            </p>
            <p className="text-[0.76rem] text-ink-muted">
              {u.email}
              {u.username && <span className="font-mono"> · @{u.username}</span>}
            </p>
          </div>
        </Td>
        <Td>
          <span className="font-mono text-[0.72rem] text-ink-muted">
            {admin ? "admin" : u.isCreator ? "creator" : "user"}
          </span>
        </Td>
        <Td><StatusChip status={status} /></Td>
        <Td className="whitespace-nowrap text-ink-muted">{fmtDate(u.createdAt)}</Td>
        <Td className="text-right">
          <button
            type="button"
            onClick={onToggle}
            className="rounded-lg border border-line px-2.5 py-1.5 text-[0.76rem] font-semibold text-ink-muted transition-colors hover:border-line-strong hover:text-ink"
          >
            {open ? "Close" : "Manage"}
          </button>
        </Td>
      </tr>
      {open && (
        <tr className="bg-surface-hover/40">
          <Td className="!pl-1" colSpan={5}>
            <div className="flex flex-wrap items-center gap-2 py-1">
              <input
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Reason (shown in the audit log)"
                className="w-56 rounded-lg border border-line bg-bg px-2.5 py-1.5 text-[0.78rem] text-ink placeholder:text-ink-faint focus:border-grove-500 focus:outline-none"
              />
              {!u.banned && !u.suspended && (
                <>
                  <input
                    value={days}
                    onChange={(e) => setDays(e.target.value.replace(/\D/g, ""))}
                    placeholder="Days"
                    inputMode="numeric"
                    className="w-16 rounded-lg border border-line bg-bg px-2.5 py-1.5 text-[0.78rem] text-ink placeholder:text-ink-faint focus:border-grove-500 focus:outline-none"
                  />
                  <ActionBtn
                    label="Suspend"
                    working={working("suspend")}
                    disabled={isSelf}
                    onClick={() => onAct(u.uid, "suspend", { reason, days: days ? Number(days) : undefined })}
                  />
                  <ActionBtn
                    label="Ban"
                    tone="danger"
                    working={working("ban")}
                    disabled={isSelf}
                    onClick={() => onAct(u.uid, "ban", { reason })}
                  />
                </>
              )}
              {(u.banned || u.suspended) && (
                <ActionBtn
                  label={u.banned ? "Unban" : "Lift suspension"}
                  working={working(u.banned ? "unban" : "unsuspend")}
                  onClick={() => onAct(u.uid, u.banned ? "unban" : "unsuspend")}
                />
              )}
              <span className="mx-1 h-5 w-px bg-line" aria-hidden />
              <ActionBtn
                label={u.isCreator ? "Remove creator" : "Make creator"}
                working={working("set_creator")}
                onClick={() => onAct(u.uid, "set_creator", { value: !u.isCreator })}
              />
              <ActionBtn
                label={admin ? "Remove admin" : "Make admin"}
                tone="danger"
                working={working("set_role")}
                disabled={isSelf}
                onClick={() => onAct(u.uid, "set_role", { role: admin ? "user" : "admin" })}
              />
            </div>
            <div className="flex flex-wrap items-center gap-2 pb-1">
              <span className="font-mono text-[0.62rem] uppercase tracking-[0.1em] text-ink-faint">
                Verification
              </span>
              {(["trusted", "proven", "expert"] as const).map((t) => (
                <ActionBtn
                  key={t}
                  label={u.tier === t ? `✓ ${t}` : t}
                  working={working("set_tier") && false}
                  onClick={() => onAct(u.uid, "set_tier", { tier: u.tier === t ? null : t })}
                />
              ))}
              {u.tier && (
                <ActionBtn
                  label="Revoke"
                  tone="danger"
                  working={working("set_tier")}
                  onClick={() => onAct(u.uid, "set_tier", { tier: null })}
                />
              )}
            </div>
          </Td>
        </tr>
      )}
    </>
  );
}

function ActionBtn({
  label,
  onClick,
  working,
  disabled,
  tone = "default",
}: {
  label: string;
  onClick: () => void;
  working?: boolean;
  disabled?: boolean;
  tone?: "default" | "danger";
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={working || disabled}
      title={disabled ? "Not available on your own account" : undefined}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[0.76rem] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40",
        tone === "danger"
          ? "border-line-strong text-ink-muted hover:border-danger/60 hover:text-danger"
          : "border-line-strong text-ink-muted hover:border-grove-500 hover:text-grove-300",
      )}
    >
      {working && <Loader2 size={12} className="animate-spin" aria-hidden />}
      {label}
    </button>
  );
}
