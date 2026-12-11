import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { AssistantPage } from '../../renderer/src/components/assistant/AssistantPage';
import { ChatShell } from '../../renderer/src/components/ChatShell';
import { LocaleProvider } from '../../renderer/src/contexts/LocaleContext';
import { ASSISTANT_THREAD_ID } from '../../renderer/src/lib/assistant-thread';
import { _resetDesktopApiCache } from '../../renderer/src/shared/desktop';

const api = vi.hoisted(() => ({
  ensureAssistantThread: vi.fn(),
  getThread: vi.fn(),
  recoverTask: vi.fn(),
  subscribeTask: vi.fn(() => () => {}),
}));

vi.mock('../../renderer/src/api', () => ({ api }));
vi.mock('../../renderer/src/components/ChatInput', () => ({
  ChatInput: () => <textarea aria-label="composer" />,
}));
vi.mock('../../renderer/src/layouts/AppLayout', () => ({
  useSidebarCollapse: () => ({ collapsed: false, setCollapsed() {} }),
}));

const originalDesktop = window.xiaokDesktop;
const home = <div data-testid="assistant-home">值得关注</div>;
const header = <div data-testid="assistant-compact-card">小K助理</div>;

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>(done => { resolve = done; });
  return { promise, resolve };
}

function thread(taskIds: string[]) {
  return {
    id: ASSISTANT_THREAD_ID, title: '小K助理', status: 'idle' as const, mode: 'work' as const,
    createdAt: 1, updatedAt: 1, starred: false, gtdBucket: 'inbox' as const, pinnedAt: null,
    currentTaskId: taskIds.at(-1) ?? null, taskIds, coverage: 'complete' as const,
  };
}

function recovery(taskId: string) {
  return { snapshot: { taskId, sessionId: taskId, status: 'completed', prompt: '已有对话内容', materials: [], events: [], createdAt: 1, updatedAt: 1 } };
}

const attentionItem = {
  source: 'internal' as const, accountKey: 'acct', sourceId: 'src', title: '需要处理的事项', summary: '摘要',
  reason: '原因', nextStep: '下一步', priority: 'now' as const, observedAt: 1, id: 'a'.repeat(64), revision: 1,
  status: 'suggested' as const, updatedAt: 1,
};

function assistantState(items: typeof attentionItem[]) {
  return { items, briefs: [], coverage: [], outbox: [], testMessages: [], active: true, scanning: false };
}

function installDesktop(getAssistantState: () => Promise<ReturnType<typeof assistantState>>) {
  const read = vi.fn(getAssistantState);
  window.xiaokDesktop = {
    ...originalDesktop,
    getGoal: async () => null,
    onGoalChanged: () => () => {},
    onGoalTaskPrepared: () => () => {},
    getAssistantState: read,
  } as typeof window.xiaokDesktop;
  _resetDesktopApiCache();
  return read;
}

function page() {
  return render(<MemoryRouter initialEntries={['/assistant']}><LocaleProvider><AssistantPage /></LocaleProvider></MemoryRouter>);
}

beforeEach(() => {
  localStorage.setItem('xiaok:locale', 'zh');
  api.ensureAssistantThread.mockReset();
  api.getThread.mockReset();
  api.recoverTask.mockReset();
  api.subscribeTask.mockClear();
});

afterEach(() => {
  cleanup();
  window.xiaokDesktop = originalDesktop;
  _resetDesktopApiCache();
  localStorage.removeItem('xiaok:locale');
});

it('does not paint the empty assistant home while an existing conversation history is still loading', async () => {
  const history = deferred<ReturnType<typeof recovery>>();
  const record = thread(['task-1']);
  api.getThread.mockResolvedValue(record);
  api.recoverTask.mockReturnValue(history.promise);
  render(<MemoryRouter><LocaleProvider>
    <ChatShell threadId={ASSISTANT_THREAD_ID} initialThread={record} emptyContent={home} conversationHeader={header} assistantHasMessages={false} />
  </LocaleProvider></MemoryRouter>);

  await waitFor(() => expect(api.recoverTask).toHaveBeenCalledWith('task-1', '小K助理'));
  expect(screen.queryByTestId('assistant-home')).toBeNull();
  expect(screen.queryByText('值得关注')).toBeNull();
  expect(screen.getByTestId('assistant-compact-card')).toBeVisible();

  await act(async () => { history.resolve(recovery('task-1')); });
  expect(await screen.findByText('已有对话内容')).toBeVisible();
  expect(screen.queryByTestId('assistant-home')).toBeNull();
  expect(screen.getByTestId('assistant-compact-card')).toBeVisible();
});

it('does not paint the empty assistant home while inbox content for an existing assistant is still loading', async () => {
  const inbox = deferred<ReturnType<typeof assistantState>>();
  api.ensureAssistantThread.mockResolvedValue(thread([]));
  const read = installDesktop(() => inbox.promise);
  page();

  await waitFor(() => expect(read).toHaveBeenCalled());
  expect(screen.queryByTestId('assistant-workspace-entry')).toBeNull();
  expect(screen.queryByText('值得关注')).toBeNull();
  expect(screen.queryByText('让小K持续关注')).toBeNull();
  expect(screen.queryByText('正在读取今日助理状态…')).toBeNull();
  expect(screen.getByTestId('assistant-compact-card')).toBeVisible();

  await act(async () => { inbox.resolve(assistantState([attentionItem])); });
  expect(await screen.findByText('1 条需要关注')).toBeVisible();
  expect(screen.getByText('需要处理的事项')).toBeVisible();
  expect(screen.queryByTestId('assistant-workspace-entry')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: '关注与连接设置' }));
  expect(screen.getByTestId('assistant-workspace-entry')).toBeVisible();
  expect(screen.getByText('让小K持续关注')).toBeVisible();
});

it('shows the assistant home once history and inbox have both settled empty', async () => {
  api.ensureAssistantThread.mockResolvedValue(thread([]));
  installDesktop(async () => assistantState([]));
  page();

  expect(await screen.findByTestId('assistant-workspace-entry')).toBeVisible();
  expect(screen.getByText('值得关注')).toBeVisible();
  expect(screen.getByText('让小K持续关注')).toBeVisible();
  expect(screen.queryByTestId('assistant-compact-card')).toBeNull();
});
