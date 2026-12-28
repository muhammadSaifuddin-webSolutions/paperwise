import { createRoot } from 'react-dom/client'
import { initial } from './storage/workspaces'
import { App } from './app/App'
import '@fontsource-variable/inter/index.css'
import './styles/style.css'
const root = createRoot(document.getElementById('root')!)
initial()
  .then((spaces) => root.render(<App spaces={spaces} />))
  .catch(() => root.render(<p>Browser storage unavailable. Allow site storage and reload.</p>))
