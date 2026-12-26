import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';
import './estilo/base.css';
import './estilo/telas.css';
import './estilo/editor.css';
import './estilo/janelas.css';
import { pedirPersistencia } from './local/banco.ts';
import { NAVEGADOR } from './nucleo/modo.ts';

// No iPhone, o editor guarda tudo neste aparelho: pede para o Safari não apagar esses dados e deixa o site abrir sem internet.
if (NAVEGADOR) { pedirPersistencia(); if ('serviceWorker' in navigator) void navigator.serviceWorker.register('sw.js'); }
createRoot(document.getElementById('raiz')!).render(<StrictMode><App /></StrictMode>);
