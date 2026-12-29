import * as T from "three";
import { loadKit } from "./karts";
import { openSprayRoom, type SprayRoom } from "../ui/screens/sprayRoom";
import "@fontsource/barlow/latin-700.css";
import "@fontsource/barlow-condensed/latin-900-italic.css";
import "../overdrive.css";

// The spray room by itself, for spray-lab.html and scripts/spray-qa.mjs. Only the
// dev server serves it. ?kart=0&driver=0 choose who stands in it.

const ask = new URLSearchParams(location.search);
const phone = matchMedia("(pointer: coarse)").matches;
const renderer = new T.WebGLRenderer({ antialias: false });
const fit = () => {
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  renderer.setSize(innerWidth, innerHeight);
};
fit();
addEventListener("resize", fit);
document.querySelector("#app")!.append(renderer.domElement);
const kit = await loadKit(renderer, phone);
const start = () => (window.sprayRoom = openSprayRoom({ kit, renderer, driver: Number(ask.get("driver") ?? 0), kart: Number(ask.get("kart") ?? 0), onClose: () => (window.sprayClosed = true) }));
declare global {
  interface Window {
    sprayRoom?: SprayRoom;
    sprayClosed?: boolean;
    openSpray: typeof start;
  }
}
window.openSpray = start;
start();
