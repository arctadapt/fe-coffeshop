import React from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/instrument-sans/400.css';
import '@fontsource/instrument-sans/500.css';
import './motion/tokens.css';
import './styles.css';
import './motion/experience.css';
import App from './app';
createRoot(document.getElementById('root')!).render(<React.StrictMode><App/></React.StrictMode>);
