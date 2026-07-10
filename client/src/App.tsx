import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.tsx';
import Layout from './components/Layout.tsx';
import PageList from './components/PageList.tsx';
import PageView from './components/PageView.tsx';
import PageEditor from './components/PageEditor.tsx';
import PageHistory from './components/PageHistory.tsx';
import LoginForm from './components/LoginForm.tsx';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<PageList />} />
            <Route path="/login" element={<LoginForm />} />
            <Route path="/wiki/new" element={<PageEditor />} />
            <Route path="/wiki/:slug" element={<PageView />} />
            <Route path="/wiki/:slug/edit" element={<PageEditor />} />
            <Route path="/wiki/:slug/history" element={<PageHistory />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </AuthProvider>
  );
}
