import { Suspense, lazy, type ReactNode } from "react";
import { createBrowserRouter, Navigate } from "react-router-dom";

import { AppShell } from "components/layout/AppShell";

const HomePage = lazy(() => import("pages/HomePage"));
const PredictPage = lazy(() => import("pages/PredictPage"));
const StatsPage = lazy(() => import("pages/StatsPage"));
const HistoryPage = lazy(() => import("pages/HistoryPage"));
const AboutPage = lazy(() => import("pages/AboutPage"));
const NotFoundPage = lazy(() => import("pages/NotFoundPage"));

const page = (element: ReactNode) => <Suspense fallback={<div className="min-h-[70vh]" />}>{element}</Suspense>;

export const router = createBrowserRouter([
  {
    path: "/",
    element: <AppShell />,
    children: [
      { index: true, element: page(<HomePage />) },
      { path: "predict/:format?", element: page(<PredictPage />) },
      { path: "stats/:format?", element: page(<StatsPage />) },
      { path: "history", element: page(<HistoryPage />) },
      { path: "about", element: page(<AboutPage />) },
      // Contact used to be its own page.
      { path: "contact", element: <Navigate to="/about#contact" replace /> },
      { path: "*", element: page(<NotFoundPage />) },
    ],
  },
]);
