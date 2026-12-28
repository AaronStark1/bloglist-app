import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'

// Unbounded 600 for display and numerals; Manrope 300 (body) and 500 (furniture).
import '@fontsource/unbounded/latin-600.css'
import '@fontsource/unbounded/latin-ext-600.css'
import '@fontsource/manrope/latin-300.css'
import '@fontsource/manrope/latin-ext-300.css'
import '@fontsource/manrope/latin-500.css'
import '@fontsource/manrope/latin-ext-500.css'

import './styles/tokens.css'
import './styles/base.css'
import './styles/shell.css'
import './styles/landing.css'
import './styles/views.css'
import './styles/orbit.css'
import './styles/theme-transition.css'

import App from './App'
import { startReveal } from './lib/reveal'
import { ThemeProvider } from './lib/theme'

startReveal(document.body)

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ThemeProvider>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </ThemeProvider>
  </StrictMode>
)
