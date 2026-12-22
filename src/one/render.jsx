import { renderToStaticMarkup } from "react-dom/server";
import Page from "./Page.jsx";
export default () => renderToStaticMarkup(<Page />);
