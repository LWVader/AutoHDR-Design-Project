import { CATALOG_INTRO } from "../config/catalog-intro";
import s from "./CatalogBrowser.styles";

function CatalogIntro({ kind }) {
  const copy = CATALOG_INTRO[kind];
  return <header className={s.intro + " p5-intro"}>
      <pre className="p5-intro-house" aria-hidden="true">{["    1","   010","  10101"," 0101010","101010101"," 1 01  1"," 0 10  0"," 1010101"].join("\n")}</pre>
      {
    /* A background hero video will be added here later; keep the page particles visible for now. */
  }
      <div className={s.introHeading}>
        <h1 className={s.introTitle}>
          {copy.lead}
          <br />
          <span className="text-mint">{copy.accent}</span>
        </h1>
        <p className="p5-intro-subtitle">{kind === "models" ? "Compare independent creator and AutoHDR looks." : "Compare finished examples and choose your tool."}</p>
      </div>
    </header>;
}
export {
  CatalogIntro
};
