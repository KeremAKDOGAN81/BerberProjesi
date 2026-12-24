import { Fragment, type CSSProperties } from "react";

/** A headline whose words rise into place one after the other. */
export function Words({ children }: { children: string }) {
  return children.split(" ").map((word, index) => (
    <Fragment key={index}>
      {index > 0 && " "}
      <span className="word" style={{ "--n": index } as CSSProperties}>
        {word}
      </span>
    </Fragment>
  ));
}
