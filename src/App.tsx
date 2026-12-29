import { BrowserRouter } from 'react-router-dom';
import { AppRoutes } from '@/AppRoutes';
import { PreferencesProvider } from '@/context/PreferencesContext';

export function App() {
  return (
    <PreferencesProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </PreferencesProvider>
  );
}

export default App;
