import { Link } from "react-router-dom";
import { useT } from "../i18n";

export function NotFound() {
  const { t } = useT();
  return (
    <div className="wrap page">
      <div className="empty">
        <h1 style={{ fontSize: "2.4rem" }}>{t("notfound.title")}</h1>
        <Link className="btn btn-primary" to="/">
          {t("notfound.back")}
        </Link>
      </div>
    </div>
  );
}
