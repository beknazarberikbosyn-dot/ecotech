import { useState } from "react";
import { useT, type Key } from "../i18n";
import { post, refreshShared } from "../lib/share";
import { checkLimits } from "../lib/risk";
import type { Sample } from "../data/region";

type Row = Sample & { hidden?: boolean };

/** Lab / moderator desk. The role is decided by the server from the code, never by this page. */
export function Review() {
  const { t } = useT();
  const [code, setCode] = useState("");
  const [role, setRole] = useState<"lab" | "moderator" | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [msg, setMsg] = useState<Key | null>(null);

  async function load() {
    const { status, json } = await post({ action: "review", code });
    if (status !== "ok") {
      setRole(null);
      setMsg(status === "error" ? "review.denied" : (`share.${status}` as Key));
      return;
    }
    setMsg(null);
    setRole(json!.role as "lab" | "moderator");
    setRows((json!.samples as Row[]).sort((a, b) => Number(!!a.confirmed) - Number(!!b.confirmed) || checkLimits(b).length - checkLimits(a).length));
  }

  async function act(id: string, action: string) {
    const { status } = await post({ action, id, code });
    if (status !== "ok") return setMsg("share.error");
    await load();
    await refreshShared();
  }

  return (
    <div className="wrap page">
      <div className="page-head">
        <div>
          <h1>{t("review.title")}</h1>
          <p className="lede" style={{ marginTop: 10 }}>
            {t("review.lead")}
          </p>
        </div>
      </div>
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          void load();
        }}
      >
        <label htmlFor="code">{t("review.code")}</label>
        <input id="code" className="input" style={{ maxWidth: 260 }} type="password" autoComplete="off" value={code} onChange={(e) => setCode(e.target.value)} />
        <button className="btn btn-primary" disabled={!code}>
          {t("review.open")}
        </button>
      </form>
      {msg && (
        <p role="alert" style={{ marginTop: 14 }}>
          {t(msg)}
        </p>
      )}
      {role && (
        <section className="sheet sheet-pad" style={{ marginTop: 20 }}>
          <h2 className="block-title">
            {t("review.role")}: {t(`confirmed.${role}` as Key)}
          </h2>
          <div className="table-scroll">
            <table className="data">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>{t("pass.date")}</th>
                  <th className="r">{t("pass.particles")}</th>
                  <th className="r">NO₃</th>
                  <th className="r">{t("pass.hardness")}</th>
                  <th className="r">pH</th>
                  <th>{t("review.state")}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((s) => (
                  <tr key={s.id}>
                    <td className="num">{s.id.slice(0, 6)}</td>
                    <td className="num">
                      {s.date}
                      {s.history?.length ? ` (+${s.history.length})` : ""}
                    </td>
                    <td className="r">{s.particlesPerL ?? "—"}</td>
                    <td className="r">{s.nitrate ?? "—"}</td>
                    <td className="r">{s.hardness ?? "—"}</td>
                    <td className="r">{s.ph ?? "—"}</td>
                    <td>
                      {s.hidden ? t("review.hidden") : s.confirmed ? t(`confirmed.${s.confirmed}` as Key) : t(`trust.${s.trust}` as Key)}
                    </td>
                    <td>
                      <div className="row">
                        <button className="btn btn-sm" onClick={() => act(s.id, s.confirmed ? "unconfirm" : "confirm")}>
                          {t(s.confirmed ? "review.unconfirm" : "review.confirm")}
                        </button>
                        {role === "moderator" && (
                          <button className="btn btn-sm btn-ghost" onClick={() => act(s.id, s.hidden ? "show" : "hide")}>
                            {t(s.hidden ? "review.show" : "review.hide")}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!rows.length && <p className="muted">{t("review.empty")}</p>}
        </section>
      )}
    </div>
  );
}
