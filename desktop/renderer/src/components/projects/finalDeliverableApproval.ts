/**
 * finalDeliverableApproval — 用户批准候选 FinalDeliverable 的唯一 renderer 入口。
 *
 * 产物 tab 的 GateSnapshotPanel（「等待最终确认」）和项目详情顶部 intervention
 * banner 的「确认交付」主按钮共用这里的请求，保证两处打到同一个
 * POST /projects/:id/final-deliverables/:deliverableId/approve，并使用同样的
 * approvalIdempotencyKey 格式。
 */

import type { ProjectIntervention } from '../../hooks/useKSwarmClient';
import { getDesktopApi } from '../../shared/desktop';

export interface GateSnapshotUserAction {
  action: string;
  deliverableId?: string;
}

export interface GateConditionSummary {
  conditionId: string;
  severity: string;
  status: string;
  blocking: boolean;
}

export interface ProjectGateSnapshot {
  projectId: string;
  phase: string | null;
  counts: Record<string, number> | null;
  conditionSummaries: GateConditionSummary[];
  artifacts: Array<{ artifactId: string; sha256: string }>;
  userActions: GateSnapshotUserAction[];
}

export type FinalDeliverableApprovalResult =
  | { ok: true; idempotent: boolean }
  | { ok: false; error: string | null; status: number | null };

export type ConfirmDeliveryOutcome =
  | { kind: 'approved'; deliverableId: string; idempotent: boolean }
  /** gate snapshot 没有给出 approve_final_deliverable，且有未解决的阻断条件。 */
  | { kind: 'blocked_by_conditions'; blockingCount: number }
  /** gate snapshot 没有给出 approve_final_deliverable，也没有阻断条件：没有候选交付物。 */
  | { kind: 'no_candidate' }
  /** 读不到 gate snapshot（代理不可用 / 项目不存在）。 */
  | { kind: 'snapshot_unavailable' }
  | { kind: 'approve_failed'; deliverableId: string; error: string | null; status: number | null };

/**
 * KSwarm 在全部任务终态且有已完成任务时给出的 intervention：
 * reason='ready_to_deliver'，primaryAction={ id:'confirm_delivery', strategy:'confirm_delivery' }，
 * primaryTaskId=null。此时 POST /projects/:id/continue 必然 404 task_not_found，
 * 正确动作是批准候选交付物。
 */
export function isConfirmDeliveryIntervention(intervention: ProjectIntervention | null | undefined): boolean {
  if (!intervention) return false;
  return intervention.reason === 'ready_to_deliver'
    || intervention.primaryAction?.strategy === 'confirm_delivery'
    || intervention.primaryAction?.id === 'confirm_delivery';
}

export async function fetchProjectGateSnapshot(projectId: string): Promise<ProjectGateSnapshot | null> {
  const api = getDesktopApi();
  if (!api?.kswarmProxyGet) return null;
  const raw = await api.kswarmProxyGet(`/projects/${encodeURIComponent(projectId)}/gate-snapshot`);
  const payload = raw as { ok?: boolean; snapshot?: ProjectGateSnapshot } | null;
  if (!payload?.ok || !payload.snapshot) return null;
  return payload.snapshot;
}

export function findApproveFinalDeliverableAction(snapshot: ProjectGateSnapshot | null): GateSnapshotUserAction | null {
  const action = snapshot?.userActions?.find(item => item.action === 'approve_final_deliverable');
  return action ?? null;
}

export function countOpenBlockingConditions(snapshot: ProjectGateSnapshot | null): number {
  return (snapshot?.conditionSummaries || []).filter(condition => condition.blocking && condition.status !== 'resolved').length;
}

export function buildApprovalIdempotencyKey(deliverableId: string, now = Date.now()): string {
  return `desktop-ui-${deliverableId}-${now}`;
}

/**
 * 与 GateSnapshotPanel 原有调用一致：走 kswarmProxyPost（preload 白名单已放行
 * POST .../final-deliverables/:id/approve）。main 侧对非 2xx 返回 null，所以失败时
 * 拿不到 KSwarm 的 error 码；调用方对 null 给出通用但明确指向交付确认入口的文案。
 */
export async function approveFinalDeliverable(projectId: string, deliverableId: string): Promise<FinalDeliverableApprovalResult> {
  const api = getDesktopApi();
  const post = api?.kswarmProxyPost;
  if (!post) return { ok: false, error: null, status: null };
  const path = `/projects/${encodeURIComponent(projectId)}/final-deliverables/${encodeURIComponent(deliverableId)}/approve`;
  try {
    const result = await post(path, { approvalIdempotencyKey: buildApprovalIdempotencyKey(deliverableId) }) as
      | { ok?: boolean; error?: unknown; status?: unknown; idempotent?: unknown }
      | null;
    if (result?.ok) return { ok: true, idempotent: result.idempotent === true };
    return {
      ok: false,
      error: typeof result?.error === 'string' ? result.error : null,
      status: typeof result?.status === 'number' ? result.status : null,
    };
  } catch {
    return { ok: false, error: null, status: null };
  }
}

/**
 * 「确认交付」：先读 gate snapshot 拿到交付物 tab 会展示的那个候选 deliverableId，
 * 再走与「等待最终确认」相同的 approve 请求。不调用 /continue。
 */
export async function confirmDeliveryViaFinalDeliverableApproval(projectId: string): Promise<ConfirmDeliveryOutcome> {
  const snapshot = await fetchProjectGateSnapshot(projectId);
  if (!snapshot) return { kind: 'snapshot_unavailable' };
  const approveAction = findApproveFinalDeliverableAction(snapshot);
  if (!approveAction?.deliverableId) {
    const blockingCount = countOpenBlockingConditions(snapshot);
    return blockingCount > 0
      ? { kind: 'blocked_by_conditions', blockingCount }
      : { kind: 'no_candidate' };
  }
  const deliverableId = approveAction.deliverableId;
  const result = await approveFinalDeliverable(projectId, deliverableId);
  if (result.ok) return { kind: 'approved', deliverableId, idempotent: result.idempotent };
  return { kind: 'approve_failed', deliverableId, error: result.error, status: result.status };
}
