import { useRef, useEffect, useState } from 'react'

import { type Paper } from '../rag/types'

import { palette } from '../data/samples'
import { save, type Workspace } from '../storage/workspaces'
import { uid } from '../app/format'
import { useIngestion } from '../features/library/useIngestion'
import { useConversation } from '../features/chat/useConversation'
function useBase(spaces: Workspace[]) {
  const [identity, setIdentity] = useState<string>(localStorage.profile || 'Alex Morgan')
  const [wid, setWid] = useState(localStorage.workspace || spaces[0].id)
  const w = spaces.find((s) => s.id === wid) ?? spaces[0]
  const role = w.members.find((m) => m.name === identity)?.role
  const admin = role === 'Admin',
    edit = admin || role === 'Editor'
  const docs = w.papers,
    cfg = w.config,
    ready = docs.filter((p) => p.status === 'Ready')
  const [screen, show] = useState(0),
    [group, setGroup] = useState(''),
    [modal, open] = useState('')
  const [drawer, setDrawer] = useState(false),
    [small, collapse] = useState(false)
  const [scope, setScope] = useState(''),
    [thread, setThreadId] = useState('')
  const [selected, select] = useState<string[]>([]),
    [filter, setFilter] = useState(''),
    [q, setQ] = useState('')
  const [sort, order] = useState('Newest'),
    [grid, setGrid] = useState(false),
    [menu, setMenu] = useState('')
  const [current, choose] = useState(''),
    [page, goto] = useState(1),
    [excerpt, cite] = useState('')
  const [message, notify] = useState(''),
    [busy, setBusy] = useState(''),
    [target, setTarget] = useState('')
  const [view, switchView] = useState('Evidence matrix'),
    [draft, setDraft] = useState(''),
    [theme, setTheme] = useState('Research findings')
  const [, render] = useState(0)
  const toast = useRef<number>(0)
  const upload = useRef<HTMLInputElement>(null)
  const conversation = useRef<HTMLDivElement>(null)
  const queue = useRef(Promise.resolve())
  const threads = w.threads.filter((t) => t.owner === identity)
  const active = threads.find((t) => t.id === thread)
  const paper = docs.find((p) => p.id === current)
  const subset = ready.filter((p) => selected.includes(p.id))
  const color = (g: string) => palette[Math.max(0, w.groups.indexOf(g)) % palette.length]
  function say(msg: string) {
    notify(msg)
    clearTimeout(toast.current)
    toast.current = window.setTimeout(() => notify(''), 4500)
  }
  function commit(event: string, write?: import('../storage/workspaces').Change, space = w) {
    space.logs.unshift({ event, actor: identity, time: Date.now(), id: uid() })
    space.logs.length = Math.min(space.logs.length, 300)
    render((n) => n + 1)
    return save(space, write).catch(() => {
      say('Storage failed. Check available browser space.')
      throw Error('Storage failed')
    })
  }
  function go(i: number, g = '') {
    show(i)
    setGroup(g)
    setScope(g)
    setMenu('')
    setQ('')
    setFilter('')
    setDrawer(false)
    open('')
    setThreadId('')
    if (i === 3) {
      setDraft('')
      switchView('Evidence matrix')
    }
    window.scrollTo(0, 0)
  }
  function enter(name: string, space: Workspace) {
    if (busy || docs.some((p) => ['Pending', 'Processing'].includes(p.status)))
      return say('Wait for processing to finish.')
    setIdentity(name)
    setWid(space.id)
    localStorage.profile = name
    localStorage.workspace = space.id
    select([])
    choose('')
    setTarget('')
    setDraft('')
    go(0)
  }
  useEffect(() => {
    const hot = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        open('')
        setMenu('')
        setDrawer(false)
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault()
        document.querySelector<HTMLInputElement>('#search')?.focus()
      }
    }
    window.addEventListener('keydown', hot)
    return () => window.removeEventListener('keydown', hot)
  }, [])
  function inspect(p: Paper, n = 1, text = '') {
    choose(p.id)
    goto(n)
    cite(text)
    open('detail')
    setMenu('')
  }
  function toggle(id: string) {
    select(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id])
    setDraft('')
  }
  const scopeLabel = (id: string) => docs.find((p) => p.id === id)?.title || id || 'All papers'
  return {
    spaces,
    identity,
    setIdentity,
    wid,
    setWid,
    w,
    role,
    admin,
    edit,
    docs,
    cfg,
    ready,
    screen,
    show,
    group,
    setGroup,
    modal,
    open,
    drawer,
    setDrawer,
    small,
    collapse,
    scope,
    setScope,
    thread,
    setThreadId,
    selected,
    select,
    filter,
    setFilter,
    q,
    setQ,
    sort,
    order,
    grid,
    setGrid,
    menu,
    setMenu,
    current,
    choose,
    page,
    goto,
    excerpt,
    cite,
    message,
    notify,
    busy,
    setBusy,
    target,
    setTarget,
    view,
    switchView,
    draft,
    setDraft,
    theme,
    setTheme,
    render,
    toast,
    upload,
    conversation,
    queue,
    threads,
    active,
    paper,
    subset,
    color,
    say,
    commit,
    go,
    enter,
    inspect,
    toggle,
    scopeLabel,
  }
}
export type WorkspaceBase = ReturnType<typeof useBase>
export function useWorkspaceState(spaces: Workspace[]) {
  const base = useBase(spaces)
  const library = useIngestion(base)
  const chat = useConversation(base)
  return { ...base, ...library, ...chat }
}
export type WorkspaceState = ReturnType<typeof useWorkspaceState>
