import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import katex from 'katex';
import 'katex/dist/katex.min.css';

// GLOBAL: Assign katex ke window agar terdeteksi oleh Quill di mana saja
window.katex = katex;

import '@/index.css'
import App from '@/App.jsx'
import { AuthProvider } from '@/context/AuthContext'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)