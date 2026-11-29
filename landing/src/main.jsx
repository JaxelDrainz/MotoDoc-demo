import React from 'react';
import { createRoot } from 'react-dom/client';
import './appStyles.js';
import { App } from './App.jsx';
import './styles.css';
import '@fontsource-variable/inter';
import './theme.css';
import './feedback.css';
// Live-site page styles load after styles.css so their reset (isolate.css) wins ties.
import './live/isolate.css';
import './live/customer.css';
import './live/garage.css';
import { MotionEffects } from './MotionEffects.jsx';
import { PixelCards } from './PixelCards.jsx';
import { Toasts } from './Toasts.jsx';
import { FeedbackLayer } from './Feedback.jsx';
import { loadSite } from './site.jsx';

loadSite();

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
    <MotionEffects />
    <PixelCards />
    <Toasts />
    <FeedbackLayer />
  </React.StrictMode>,
);
