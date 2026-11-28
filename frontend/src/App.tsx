import { Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/common/ProtectedRoute';
import  Login  from './pages/Login';
import { Overview } from './pages/Overview';
import { PlatformView } from './pages/PlatformView';
import { Posts } from './pages/Posts';
import { Settings } from './pages/Settings';

export default function App() {
  return <Routes><Route path="/login" element={<Login />} /><Route element={<ProtectedRoute />}><Route path="/" element={<Overview />} /><Route path="/platforms/:platform" element={<PlatformView />} /><Route path="/posts" element={<Posts />} /><Route path="/settings" element={<Settings />} /></Route><Route path="*" element={<Navigate to="/" replace />} /></Routes>;
}
