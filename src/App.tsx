import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { Patterns } from "./components/Patterns";
import { Landing } from "./pages/Landing";
import { Check } from "./pages/Check";
import { Passport } from "./pages/Passport";
import { Wells } from "./pages/Wells";
import { Appeal } from "./pages/Appeal";
import { NotFound } from "./pages/NotFound";
import { Review } from "./pages/Review";

// Leaflet is the heaviest dependency; load it only on the map page.
const MapPage = lazy(() => import("./pages/MapPage"));

export function App() {
  return (
    <>
      <Patterns />
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Landing />} />
          <Route path="check" element={<Check />} />
          <Route path="passport/:id" element={<Passport />} />
          <Route
            path="map"
            element={
              <Suspense fallback={<div className="wrap page" aria-busy="true" />}>
                <MapPage />
              </Suspense>
            }
          />
          <Route path="wells" element={<Wells />} />
          <Route path="appeal" element={<Appeal />} />
          <Route path="review" element={<Review />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </>
  );
}
