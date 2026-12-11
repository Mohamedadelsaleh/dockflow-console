import { Stage } from "./stage";
import { Chrome, Rail } from "./chrome";

export function InnerPage({
  active,
  eyebrow,
  title,
  sub,
  children,
}: {
  active: string;
  eyebrow: string;
  title: string;
  sub: string;
  children: React.ReactNode;
}) {
  return (
    <Stage>
      <div className="win">
        <Chrome active={active} />
        <div className="body">
          <Rail active={active} />
          <div className="wide">
            <div className="pagehead">
              <p className="eyebrow">{eyebrow}</p>
              <h1 className="pagehead__title">{title}</h1>
              <p className="pagehead__sub">{sub}</p>
            </div>
            {children}
          </div>
        </div>
      </div>
    </Stage>
  );
}
