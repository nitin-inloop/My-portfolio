import FoldText from "./reactbits/FoldText.jsx";

/* Section titles unfold letter by letter, the way the paper cards do. */
export default function Heading({ children, splitBy = "char", ...rest }) {
  return <h2><FoldText text={children} splitBy={splitBy} trigger="scroll" duration={0.7} stagger={splitBy === "char" ? 0.03 : 0.07} {...rest} /></h2>;
}
