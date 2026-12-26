import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';
import './estilo/base.css';
import './estilo/telas.css';
import './estilo/editor.css';
import './estilo/janelas.css';
createRoot(document.getElementById('raiz')!).render(<StrictMode><App /></StrictMode>);
