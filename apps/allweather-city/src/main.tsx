import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

// 避免 StrictMode 双挂载导致 WebGL 上下文重复初始化
createRoot(document.getElementById('root')!).render(<App />)