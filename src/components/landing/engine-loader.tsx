"use client";

import { useEffect } from "react";

/**
 * Starts the gallery engine (public/js/hero3d.js, plain ES modules with a vendored three.js) once the markup has
 * hydrated: it finds the landing's elements by id and drives them from then on, outside React. Module scripts run
 * once per page, so a second effect run (Strict Mode) adds a tag that does nothing.
 */
export function EngineLoader() {
  useEffect(() => {
    if (document.querySelector("script[data-gallery-engine]")) return;
    const script = document.createElement("script");
    script.type = "module";
    script.src = "/js/hero3d.js?v=1";
    script.dataset.galleryEngine = "";
    document.body.append(script);
  }, []);
  return null;
}
