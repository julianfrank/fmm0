// src/utils/members/index.ts
import type { FinancialData, FamilyMember, PdfExtract } from "../types";
import { uid } from "../types";

export function normMemberName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}
export function displayMemberName(name: string): string {
  return name.trim().replace(/\s+/g, " ");
}

export function findMemberByName(members: FamilyMember[], name: string): FamilyMember | undefined {
  const n = normMemberName(name);
  if (!n) return undefined;
  return members.find(
    (m) => normMemberName(m.name) === n || (m.aliases || []).some((a) => normMemberName(a) === n),
  );
}

export function upsertMember(
  members: FamilyMember[],
  rawName: string,
  source: FamilyMember["source"],
): { members: FamilyMember[]; member: FamilyMember | null } {
  const name = displayMemberName(rawName);
  if (!name) return { members, member: null };
  const existing = findMemberByName(members, name);
  if (existing) {
    const n = normMemberName(name);
    const canon = normMemberName(existing.name);
    const aliases = new Set((existing.aliases || []).map(normMemberName));
    const nextAliases = [...(existing.aliases || [])];
    if (n !== canon && !aliases.has(n)) nextAliases.push(name);
    if (nextAliases.length === (existing.aliases || []).length)
      return { members, member: existing };
    const updated = { ...existing, aliases: nextAliases };
    return { members: members.map((m) => (m.id === updated.id ? updated : m)), member: updated };
  }
  const member: FamilyMember = {
    id: uid(),
    name,
    aliases: [],
    createdAt: new Date().toISOString(),
    source,
  };
  return { members: [...members, member], member };
}

export function resolveMemberTag(
  members: FamilyMember[],
  memberName: string | null | undefined,
  memberId: string | null | undefined,
  source: FamilyMember["source"],
): { members: FamilyMember[]; memberId: string | null; memberName: string | null } {
  if (memberId) {
    const byId = members.find((m) => m.id === memberId);
    if (byId) return { members, memberId: byId.id, memberName: byId.name };
  }
  if (memberName && memberName.trim()) {
    const res = upsertMember(members, memberName, source);
    if (res.member)
      return { members: res.members, memberId: res.member.id, memberName: res.member.name };
  }
  return { members, memberId: null, memberName: null };
}

export function tagExtract(
  extract: PdfExtract,
  members: FamilyMember[],
): { extract: PdfExtract; members: FamilyMember[] } {
  const r = resolveMemberTag(members, extract.memberName, extract.memberId, "import");
  return {
    members: r.members,
    extract: { ...extract, memberId: r.memberId, memberName: r.memberName },
  };
}

export function ensureMembersFromData(data: FinancialData): FinancialData {
  let members = Array.isArray(data.members) ? [...data.members] : [];
  const extracts: PdfExtract[] = [];
  for (const ex of data.extracts || []) {
    const t = tagExtract(ex, members);
    members = t.members;
    extracts.push(t.extract);
  }
  // ensure members referenced by ledger postings exist in table
  for (const e of data.ledger?.entries || []) {
    for (const p of e.postings || []) {
      if (p.memberName || p.memberId) {
        const r = resolveMemberTag(members, p.memberName, p.memberId, "discovered");
        members = r.members;
        p.memberId = r.memberId;
        p.memberName = r.memberName;
      }
    }
  }
  return { ...data, members, extracts, ledger: data.ledger };
}

export function mergeMembersInData(
  data: FinancialData,
  sourceId: string,
  targetId: string,
  friendlyName?: string,
): FinancialData {
  if (sourceId === targetId) return data;
  const source = data.members.find((m) => m.id === sourceId);
  const target = data.members.find((m) => m.id === targetId);
  if (!source || !target) return data;
  const nextName = displayMemberName(friendlyName || target.name);
  const aliasSet = new Set<string>();
  const addAlias = (v: string) => {
    const n = normMemberName(v);
    if (!n || n === normMemberName(nextName)) return;
    if (![...aliasSet].some((a) => normMemberName(a) === n)) aliasSet.add(v.trim());
  };
  for (const a of target.aliases || []) addAlias(a);
  for (const a of source.aliases || []) addAlias(a);
  addAlias(source.name);
  if (normMemberName(target.name) !== normMemberName(nextName)) addAlias(target.name);
  const mergedTarget: FamilyMember = { ...target, name: nextName, aliases: [...aliasSet] };
  const members = data.members
    .filter((m) => m.id !== sourceId)
    .map((m) => (m.id === targetId ? mergedTarget : m));
  const retag = <T extends { memberId?: string | null; memberName?: string | null }>(r: T): T => {
    if (r.memberId === sourceId) return { ...r, memberId: targetId, memberName: nextName };
    if (r.memberId === targetId) return { ...r, memberName: nextName };
    const name = r.memberName ? normMemberName(r.memberName) : "";
    if (
      name &&
      (name === normMemberName(source.name) ||
        (source.aliases || []).some((a) => normMemberName(a) === name) ||
        name === normMemberName(target.name) ||
        (target.aliases || []).some((a) => normMemberName(a) === name))
    )
      return { ...r, memberId: targetId, memberName: nextName };
    return r;
  };
  const ledger = {
    ...data.ledger,
    entries: data.ledger.entries.map((e) => ({ ...e, postings: e.postings.map((p) => retag(p)) })),
  };
  return { ...data, members, ledger, extracts: data.extracts.map(retag) };
}

export function renameMemberInData(
  data: FinancialData,
  memberId: string,
  friendlyName: string,
): FinancialData {
  const name = displayMemberName(friendlyName);
  if (!name) return data;
  const target = data.members.find((m) => m.id === memberId);
  if (!target) return data;
  const oldName = target.name;
  const aliases = [...(target.aliases || [])];
  if (
    normMemberName(oldName) !== normMemberName(name) &&
    !aliases.some((a) => normMemberName(a) === normMemberName(oldName))
  )
    aliases.push(oldName);
  const members = data.members.map((m) => (m.id === memberId ? { ...m, name, aliases } : m));
  const retag = <T extends { memberId?: string | null; memberName?: string | null }>(r: T): T =>
    r.memberId === memberId ? { ...r, memberName: name } : r;
  const ledger = {
    ...data.ledger,
    entries: data.ledger.entries.map((e) => ({ ...e, postings: e.postings.map((p) => retag(p)) })),
  };
  return { ...data, members, ledger, extracts: data.extracts.map(retag) };
}
