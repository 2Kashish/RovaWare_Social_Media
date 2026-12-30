import React from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.jsx';
import AuthGate from './AuthGate.jsx';
import {demoMode} from './api.js';
import './styles.css';
createRoot(document.getElementById('root')).render(demoMode?<App/>:<AuthGate/>);
