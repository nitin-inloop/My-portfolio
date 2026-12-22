import FoldText from "./reactbits/FoldText.jsx";

/* Section titles unfold letter by letter, the way the paper cards do. */
export default function Heading({ children, className, splitBy = "char", ...rest }) {
  return (
    <h2 className={className}>
      <FoldText text={children} splitBy={splitBy} trigger="scroll" hinge="top" duration={0.7} stagger={splitBy === "char" ? 0.03 : 0.07} fontSize="inherit" fontWeight="inherit" color="currentColor" {...rest} />
    </h2>
  );
}
