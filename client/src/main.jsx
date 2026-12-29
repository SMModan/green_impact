import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { AuthProvider } from './auth.jsx';
import { CmsProvider } from './cms.jsx';
import { I18nProvider } from './i18n.jsx';
import { ToastProvider } from './ui.jsx';
import { ApiLoader } from './loader.jsx';
import { FormValidationProvider } from './formValidation.jsx';
import './styles.css';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <I18nProvider>
        <CmsProvider>
          <AuthProvider>
            <ToastProvider>
              <FormValidationProvider>
                <App />
                <ApiLoader />
              </FormValidationProvider>
            </ToastProvider>
          </AuthProvider>
        </CmsProvider>
      </I18nProvider>
    </BrowserRouter>
  </React.StrictMode>
);
