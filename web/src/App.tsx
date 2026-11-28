import { BrowserRouter, HashRouter, Route, Routes } from "react-router-dom";
import { AppProvider } from "./lib/app-context";
import { Layout } from "./components/Layout";
import { Home } from "./pages/Home";
import { Search } from "./pages/Search";
import { Categories } from "./pages/Categories";
import { DrugDetail } from "./pages/DrugDetail";
import { Favorites } from "./pages/Favorites";
import { Assistant } from "./pages/Assistant";
import { Settings } from "./pages/Settings";
import { Admin } from "./pages/Admin";
import { NotFound } from "./pages/NotFound";

// The Android shell loads the app from file:// where the History API cannot
// deep-link, so it needs hash routing. The web build keeps clean URLs.
const Router = import.meta.env.VITE_TARGET === "android" ? HashRouter : BrowserRouter;

export default function App() {
  return (
    <AppProvider>
      <Router>
        <Routes>
          <Route
            path="*"
            element={
              <Layout>
                <Routes>
                  <Route path="/" element={<Home />} />
                  <Route path="/search" element={<Search />} />
                  <Route path="/categories" element={<Categories />} />
                  <Route path="/drug/:slug" element={<DrugDetail />} />
                  <Route path="/favorites" element={<Favorites />} />
                  <Route path="/assistant" element={<Assistant />} />
                  <Route path="/settings" element={<Settings />} />
                  <Route path="/admin" element={<Admin />} />
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </Layout>
            }
          />
        </Routes>
      </Router>
    </AppProvider>
  );
}
