import { StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { createMemoryStore } from './data/store'
import { PreviewMenu } from './preview/PreviewMenu'
import { sampleState } from './preview/sample'
import './styles.css'

const store = createMemoryStore(sampleState())

function Preview() {
  const [online, setOnline] = useState(true)
  return (
    <App
      store={store}
      online={online}
      menu={<PreviewMenu store={store} online={online} setOnline={setOnline} />}
    />
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Preview />
  </StrictMode>,
)
