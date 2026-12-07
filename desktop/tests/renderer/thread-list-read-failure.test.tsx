import { afterEach, expect, it, vi } from 'vitest'
import { act, cleanup, render, screen } from '@testing-library/react'
import { THREAD_LIST_CHANGED_EVENT } from '../../renderer/src/api'
import { ThreadListProvider, useThreadList } from '../../renderer/src/contexts/thread-list'

const mocks = vi.hoisted(() => ({ list: vi.fn() }))
vi.mock('../../renderer/src/contexts/auth', () => ({ useAuth: () => ({ accessToken: 'local-token' }) }))
vi.mock('../../renderer/src/api', () => ({
  isApiError: () => false,
  listThreads: mocks.list,
  THREAD_LIST_CHANGED_EVENT: 'xiaok:thread-list-changed',
  updateThreadMode: vi.fn(),
  updateThreadSidebarState: vi.fn(),
}))

function Probe() {
  const { readUnavailable, threads } = useThreadList()
  return <>
    <p>{readUnavailable ? 'read unavailable' : 'read ready'}</p>
    <p>{threads.filter(thread => thread.mode === 'chat').length} chat</p>
    <p>{threads.filter(thread => thread.mode === 'work').length} work</p>
  </>
}

function mountSidebar() {
  render(<ThreadListProvider><Probe /></ThreadListProvider>)
}

async function advance(ms: number) {
  await act(async () => { await vi.advanceTimersByTimeAsync(ms) })
}

afterEach(() => {
  cleanup()
  localStorage.clear()
  vi.restoreAllMocks()
  mocks.list.mockReset()
  vi.useRealTimers()
})

it('shows a failed Main read and retries until one complete list succeeds', async () => {
  vi.useFakeTimers()
  mocks.list.mockRejectedValueOnce(Error('continuity_unavailable')).mockResolvedValue([])
  mountSidebar()
  await advance(0)
  expect(screen.getByText('read unavailable')).toBeVisible()
  expect(mocks.list).toHaveBeenCalledExactlyOnceWith('local-token', { limit: Number.MAX_SAFE_INTEGER })
  await advance(1_000)
  expect(screen.getByText('read ready')).toBeVisible()
  expect(mocks.list).toHaveBeenCalledTimes(2)
})

it('backs off repeated failures without losing the prior list', async () => {
  vi.useFakeTimers()
  mocks.list.mockResolvedValueOnce([{ id: 'example', mode: 'work' }]).mockRejectedValue(Error('continuity_unavailable'))
  mountSidebar()
  await advance(30_000)
  expect(screen.getByText('read unavailable')).toBeVisible()
  expect(screen.getByText('1 work')).toBeVisible()
  expect(mocks.list).toHaveBeenCalledTimes(2)
  await advance(3_000)
  expect(mocks.list).toHaveBeenCalledTimes(4)
  await advance(3_999)
  expect(mocks.list).toHaveBeenCalledTimes(4)
  await advance(1)
  expect(mocks.list).toHaveBeenCalledTimes(5)
})

it('reads both modes once and waits 30 seconds between idle refreshes', async () => {
  vi.useFakeTimers()
  mocks.list.mockResolvedValue(['chat', 'work'].flatMap(mode =>
    Array.from({ length: 205 }, (_, index) => ({ id: `${mode}-${index}`, mode })),
  ))
  mountSidebar()
  await advance(29_999)
  expect(mocks.list).toHaveBeenCalledTimes(1)
  expect(screen.getByText('200 chat')).toBeVisible()
  expect(screen.getByText('200 work')).toBeVisible()
  await advance(1)
  expect(mocks.list).toHaveBeenCalledTimes(2)
})

it('pauses while hidden and refreshes on return without duplicating a pending read', async () => {
  vi.useFakeTimers()
  const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false)
  mocks.list.mockResolvedValue([])
  mountSidebar()
  await advance(0)
  hidden.mockReturnValue(true)
  document.dispatchEvent(new Event('visibilitychange'))
  await advance(120_000)
  expect(mocks.list).toHaveBeenCalledTimes(1)
  hidden.mockReturnValue(false)
  document.dispatchEvent(new Event('visibilitychange'))
  window.dispatchEvent(new Event('focus'))
  await advance(0)
  expect(mocks.list).toHaveBeenCalledTimes(2)
})

it('coalesces local changes during a read into one follow-up and stops after unmount', async () => {
  vi.useFakeTimers()
  let finish!: () => void
  mocks.list.mockImplementationOnce(() => new Promise<unknown[]>(resolve => { finish = () => resolve([]) }))
    .mockResolvedValueOnce([{ id: 'new-thread', mode: 'work' }])
  const view = render(<ThreadListProvider><Probe /></ThreadListProvider>)
  window.dispatchEvent(new Event(THREAD_LIST_CHANGED_EVENT))
  window.dispatchEvent(new Event('xiaok:scheduled-tasks-updated'))
  await advance(60_000)
  expect(mocks.list).toHaveBeenCalledTimes(1)
  await act(async () => { finish() })
  expect(mocks.list).toHaveBeenCalledTimes(2)
  expect(screen.getByText('1 work')).toBeVisible()
  view.unmount()
  window.dispatchEvent(new Event(THREAD_LIST_CHANGED_EVENT))
  await advance(60_000)
  expect(mocks.list).toHaveBeenCalledTimes(2)
})
