import {lazy, StrictMode, Suspense} from 'react';
import {createRoot} from 'react-dom/client';
import {Capacitor} from '@capacitor/core';
import App from './App.tsx';
import './index.css';

// Android WebView flickers when a blurred overlay (backdrop-filter) sits over the board:
// on the phone app overlays use plain dark tints instead (see index.css).
if (Capacitor.getPlatform() === 'android') document.documentElement.setAttribute('data-android', '');

const GiangHoPreview = lazy(() => import('./components/GiangHoPreview'));
const preview = new URLSearchParams(window.location.search).get('preview') === 'giang-ho';

const renderApp = () => createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {preview ? <Suspense fallback={null}><GiangHoPreview /></Suspense> : <App />}
  </StrictMode>,
);

// Canvas textures rasterize text once; load the bundled font before the first board mounts.
if (document.fonts) {
  void document.fonts.load('700 32px "Xiangqi Han"').catch(() => []).then(renderApp);
} else {
  renderApp();
}
