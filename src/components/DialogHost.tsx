import { X } from 'lucide-react'

import { DocumentDialogs } from '../features/library/DocumentDialogs'
import { ChatDialogs } from '../features/chat/ChatDialogs'
import { AccountDialogs } from '../features/workspace/AccountDialogs'
import { SettingsDialog } from '../features/workspace/SettingsDialog'
import { useWorkspace } from '../app/context'

export function DialogHost() {
  const { modal, open } = useWorkspace()
  const titles: Record<string, string> = {
    detail: 'Paper details',
    upload: 'Upload papers',
    edit: 'Edit metadata',
    delete: 'Delete paper?',
    group: 'New collection',
    filter: 'Filter papers',
    settings: 'Workspace settings',
    members: 'Manage members',
    account: 'Switch workspace',
    feedback: 'Flag citation',
    history: 'Chat history',
    select: 'Select papers',
    help: 'Using Paperwise',
  }
  return (
    <div
      className="overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) open('')
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label={titles[modal]}
        className={'dialog ' + (modal === 'detail' ? 'wide' : '')}
      >
        <div className="heading">
          <h2>{titles[modal]}</h2>
          <button className="plain" aria-label="Close" onClick={() => open('')}>
            <X />
          </button>
        </div>
        <DocumentDialogs />
        <ChatDialogs />
        <AccountDialogs />
        <SettingsDialog />
      </section>
    </div>
  )
}
