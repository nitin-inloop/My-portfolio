import later from "./later.jsx";
import { profile } from "./data.js";

const FoldSend = later(() => import("./reactbits/FoldSend.jsx"));

async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const box = Object.assign(document.createElement("textarea"), { value: text, readOnly: true });
    box.style.cssText = "position:fixed;top:0;opacity:0";
    document.body.append(box);
    box.select();
    const ok = document.execCommand("copy");
    box.remove();
    if (!ok) throw new Error("copy refused");
  }
}

/* Copies the address, then opens the visitor's mail app. It never claims a
   message was sent, because nothing is until they send it. */
export default function Mail(props) {
  const open = () => { window.location.href = `mailto:${profile.email}`; };
  return (
    <FoldSend
      onSend={() => copy(profile.email)} onSuccess={open} onError={open}
      label="Send an email" pendingLabel="Copying the address" successLabel="Email copied" retryLabel="Try again" width={158} height={42} radius={9} {...props}
    />
  );
}
