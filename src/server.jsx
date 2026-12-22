import { renderToPipeableStream } from "react-dom/server";
import { Writable } from "node:stream";
import App from "./App.jsx";

/* The whole page as HTML, used once by the build. */
export default function render() {
  return new Promise((done, fail) => {
    let html = "";
    const out = new Writable({ write(chunk, _, next) { html += chunk; next(); }, final(next) { next(); done(html); } });
    const { pipe } = renderToPipeableStream(<App />, { onAllReady: () => pipe(out), onError: fail });
  });
}
