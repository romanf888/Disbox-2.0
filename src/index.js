import 'bootstrap/dist/css/bootstrap.css';
import React from 'react';
import ReactDOM from 'react-dom';
import {
  HashRouter, Route, Routes
} from "react-router-dom";
import App from './App';
import File from './File';
import Home from './Home';
import './index.css';
import reportWebVitals from './reportWebVitals';
import Setup from './Setup';
import AuthCallback from './AuthCallback';

function HomeOrApp() {
  if (localStorage.getItem("webhookUrl") === null) {
    return <Home />
  } else {
    return <App />
  }
}

const isDiscordCallback = window.location.hash && window.location.hash.includes("access_token=");
const isSharedFile = window.location.pathname.endsWith("/file") || (window.location.search.includes("name=") && window.location.search.includes("size="));

ReactDOM.render(
  <React.StrictMode>
    <HashRouter>
      {isDiscordCallback ? (
        <AuthCallback />
      ) : isSharedFile ? (
        <File />
      ) : (
        <Routes>
          <Route path="/" element={<HomeOrApp />}/>
          <Route path="" element={<HomeOrApp />}/>
          <Route path="home" element={<Home />}/>
          <Route path="setup" element={<Setup />} />
          <Route path="file" element={<File />} />
          <Route path="auth-callback" element={<AuthCallback />} />
          <Route path="*" element={<HomeOrApp />} />
        </Routes>
      )}
    </HashRouter>
  </React.StrictMode>,
  document.getElementById('root')
);

reportWebVitals();
