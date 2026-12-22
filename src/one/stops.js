/* The film is 76 beats long. These are the places where it can stand still: the ball lies on something at each. */
export const ORDER = ["context-labs", "access-labs", "logorhythms", "affordly", "ledgerflow", "ghat-watch", "backendfoundry", "motionfoundry", "pydev", "diffumint", "atmopredict", "sonicpersona"];
export const STOPS = [
  { b: 0.6, part: "top" }, { b: 9, part: "what" }, { b: 11, part: "what" }, { b: 13, part: "what" },
  ...ORDER.map((slug, i) => ({ b: i < 4 ? 17 + i * 2 : 20.5 + i, part: "work", slug })),
  ...[35, 37, 39, 41, 42, 43, 44, 45].map((b) => ({ b, part: "path" })),
  { b: 49.75, part: "motto", light: true }, { b: 51.72, part: "motto", light: true }, { b: 53.32, part: "motto", light: true },
  { b: 57, part: "wins" }, { b: 59, part: "wins" }, { b: 61, part: "wins" }, { b: 63.5, part: "wins" }, { b: 65.5, part: "wins" }, { b: 72, part: "hello" },
];
