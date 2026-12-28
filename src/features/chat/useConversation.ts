import { type Thread } from '../../storage/workspaces'
import { uid } from '../../app/format'

import { answerQuestion } from '../../rag/pipeline'
import type { WorkspaceBase } from '../../app/useWorkspace'
export function useConversation({
  identity,
  w,
  ready,
  scope,
  setScope,
  setThreadId,
  busy,
  setBusy,
  conversation,
  active,
  say,
  commit,
  go,
}: WorkspaceBase) {
  async function submit(question: string, fromLibrary = false, chosen = scope) {
    const questionText = question.trim()
    if (!questionText || busy || questionText.length > 600) return
    const t: Thread = (!fromLibrary && active) || {
      id: uid(),
      owner: identity,
      scope: chosen,
      replies: [],
    }
    const allowed = ready.filter((p) => !chosen || p.id === chosen || p.collection === chosen)
    if (!allowed.length) return say('Add a ready paper to this scope first.')
    if (fromLibrary) go(1)
    setScope(chosen)
    setThreadId(t.id)
    setBusy('Retrieving evidence…')
    try {
      let promptText = questionText
      if (t.replies.length && /\b(it|they|their|its|that|those|them)\b/i.test(questionText))
        promptText = t.replies.at(-1)!.q + ' ' + questionText
      const reply = await answerQuestion(w, chosen, questionText, promptText, setBusy, say)
      if (!w.threads.includes(t)) w.threads.unshift(t)
      t.replies.push({ id: uid(), q: questionText, scope: chosen, ...reply })
      await commit('Query ' + t.id)
      setTimeout(() => conversation.current?.scrollIntoView({ behavior: 'smooth' }), 60)
      return true
    } catch (e) {
      say((e as Error).message)
    } finally {
      setBusy('')
    }
  }
  return { submit }
}
