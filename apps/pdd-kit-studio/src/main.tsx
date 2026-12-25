import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Toaster } from '@/components/ui/sonner'
import { StudioApp } from '@/components/StudioApp'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <StudioApp />
    <Toaster richColors position="top-center" />
  </StrictMode>,
)