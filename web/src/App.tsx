import { Navigate, Route, Routes } from 'react-router-dom';
import { CatalogProvider, KidShell } from './lib/kid';
import Admin from './pages/Admin';
import AvatarPage from './pages/AvatarPage';
import Collection from './pages/Collection';
import GamePage from './pages/GamePage';
import Landing from './pages/Landing';
import { MissionList, MissionPage } from './pages/Missions';
import Parents from './pages/Parents';
import PlacePage from './pages/PlacePage';
import Play from './pages/Play';
import Privacy from './pages/Privacy';
import World from './pages/World';

export default function App() {
  return (
    <CatalogProvider>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/privacidad" element={<Privacy />} />
        <Route path="/padres" element={<Parents />} />
        <Route path="/jugar" element={<Play />} />
        <Route path="/admin" element={<Admin />} />
        <Route element={<KidShell><KidRoutes /></KidShell>} path="/*" />
      </Routes>
    </CatalogProvider>
  );
}
function KidRoutes() {
  return (
    <Routes>
      <Route path="/mundo" element={<World />} />
      <Route path="/lugar/:id" element={<PlacePage />} />
      <Route path="/juego/:id" element={<GamePage />} />
      <Route path="/avatar" element={<AvatarPage />} />
      <Route path="/coleccion" element={<Collection />} />
      <Route path="/misiones" element={<MissionList />} />
      <Route path="/misiones/:id" element={<MissionPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
