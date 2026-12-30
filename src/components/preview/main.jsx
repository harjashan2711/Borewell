import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Lab } from './Lab.jsx'
import { Play } from './Play.jsx'

const Page = window.location.search === '?lab' ? Lab : Play

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Page />
  </StrictMode>,
)
