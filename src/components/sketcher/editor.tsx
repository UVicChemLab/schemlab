"use client";

import { useMemo } from "react";
import { Editor } from "ketcher-react";
import { type Ketcher } from "ketcher-core";
import { StandaloneStructServiceProvider } from "ketcher-standalone";
import type { Observable } from "@legendapp/state";
import { useRouter } from "next/navigation";
import "ketcher-react/dist/index.css";

interface ButtonConfig {
  hidden?: boolean;
}
type ButtonName =
  | "layout"
  | "clean"
  | "arom"
  | "dearom"
  | "cip"
  | "check"
  | "analyse"
  | "recognize"
  | "miew"
  | "settings"
  | "help"
  | "about"
  | "fullscreen"
  | "sgroup"
  | "reaction-plus"
  | "arrows"
  | "reaction-arrow-open-angle"
  | "reaction-arrow-filled-triangle"
  | "reaction-arrow-filled-bow"
  | "reaction-arrow-dashed-open-angle"
  | "reaction-arrow-failed"
  | "reaction-arrow-both-ends-filled-triangle"
  | "reaction-arrow-equilibrium-filled-half-bow"
  | "reaction-arrow-equilibrium-filled-triangle"
  | "reaction-arrow-equilibrium-open-angle"
  | "reaction-arrow-unbalanced-equilibrium-filled-half-bow"
  | "reaction-arrow-unbalanced-equilibrium-open-half-angle"
  | "reaction-arrow-unbalanced-equilibrium-large-filled-half-bow"
  | "reaction-arrow-unbalanced-equilibrium-filled-half-triangle"
  | "reaction-arrow-elliptical-arc-arrow-filled-bow"
  | "reaction-arrow-elliptical-arc-arrow-filled-triangle"
  | "reaction-arrow-elliptical-arc-arrow-open-angle"
  | "reaction-arrow-elliptical-arc-arrow-open-half-angle"
  | "reaction-mapping-tools"
  | "reaction-automap"
  | "reaction-map"
  | "reaction-unmap"
  | "rgroup"
  | "rgroup-label"
  | "rgroup-fragment"
  | "rgroup-attpoints"
  | "shape"
  | "shape-ellipse"
  | "shape-rectangle"
  | "shape-line"
  | "text"
  | "enhanced-stereo";

// eslint-disable-next-line
type ButtonsConfig = { [buttonName in ButtonName]?: ButtonConfig };

const getHiddenButtonsConfig = (): ButtonsConfig => {
  const searchParams = new URLSearchParams(window.location.search);
  const hiddenButtons = searchParams.get("hiddenControls");

  const baseConfig: ButtonsConfig = {
    arom: { hidden: true },
    dearom: { hidden: true },
    cip: { hidden: true },
    miew: { hidden: true },
    help: { hidden: true },
    about: { hidden: true },
    sgroup: { hidden: true },
    rgroup: { hidden: true },
    "rgroup-attpoints": { hidden: true },
    "rgroup-fragment": { hidden: true },
    "rgroup-label": { hidden: true },
  };

  if (!hiddenButtons) return baseConfig;

  return hiddenButtons.split(",").reduce<ButtonsConfig>((acc, button) => {
    if (button) acc[button as ButtonName] = { hidden: true };

    return acc;
  }, baseConfig);
};

const SketcherEditor = ({
  ketcher$,
  initialContent,
}: {
  ketcher$: Observable<Ketcher | null>;
  initialContent?: string;
}) => {
  // Indigo runs in-browser (WASM worker, bundled via ketcher-standalone) -
  // no remote structure service, works offline.
  // Ketcher reinitializes its structure service whenever this prop changes,
  // which aborts in-flight conversions (e.g. getSmiles on submit). Keep one
  // provider for the lifetime of the editor.
  const structServiceProvider = useMemo(
    () => new StandaloneStructServiceProvider(),
    [],
  );

  const router = useRouter();

  const hiddenButtonsConfig = useMemo(() => getHiddenButtonsConfig(), []);

  return (
    <Editor
      errorHandler={(message) => {
        console.log("Error Message:", message);
        router.refresh();
      }}
      staticResourcesUrl={"/"}
      structServiceProvider={structServiceProvider}
      buttons={hiddenButtonsConfig}
      onInit={(ketcher: Ketcher) => {
        ketcher$.set(ketcher);
        window.ketcher = ketcher;
        window.parent.postMessage(
          {
            eventType: "init",
          },
          "*",
        );
        if (initialContent) {
          ketcher.setMolecule(initialContent).catch(() => {
            router.refresh();
            console.log("error");
          });
        } else {
          ketcher.editor.clear();
        }
      }}
    />
  );
};

export default SketcherEditor;
