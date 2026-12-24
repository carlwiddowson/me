import { AbstractBand } from "../components/AbstractBand";
import { useState } from "react";
import { PROFILE } from "../data/profile";

export function ContactPage() {
  const [copied, setCopied] = useState(false);

  const copyPortfolioUrl = () => {
    const url = "https://carlwiddowson.github.io/me/";
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(url).then(() => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      });
    }
  };

  return (
    <>
    <div className="container">
      <header className="page-header">
        <p className="eyebrow">Contact</p>
        <h1 className="page-title">Say hello.</h1>
        <p className="page-lead">
          Always glad to talk about programmable settlement, XRPL / RLUSD
          infrastructure, open-source developer tools, and thoughtful software
          design.
        </p>
      </header>

    </div>

    <AbstractBand />

    <div className="container">
      <div className="two-col">
        <aside className="meta-stack">
          <div className="meta-block">
            <div className="eyebrow">Based In</div>
            <p className="meta-value">{PROFILE.location}</p>
            <p className="eyebrow" style={{ marginTop: "0.3rem" }}>
              Eastern Time (UTC-5)
            </p>
          </div>
          <div className="meta-block">
            <div className="eyebrow">Direct</div>
            <p className="meta-value">
              Best reached via LinkedIn or X, or on GitHub for open-source work.
            </p>
          </div>
          <div className="meta-block">
            <div className="eyebrow">Share This Site</div>
            <button
              type="button"
              className="artwork-btn"
              style={{ marginTop: "0.55rem" }}
              onClick={copyPortfolioUrl}
            >
              {copied ? "Copied URL" : "Copy Portfolio URL"}
            </button>
          </div>
        </aside>

        <ul className="contact-list">
          {PROFILE.links.map((item) => (
            <li key={item.label}>
              <a
                href={item.href}
                target="_blank"
                rel="noreferrer"
                className="contact-row"
              >
                <span className="contact-label">{item.label}</span>
                <div>
                  <div className="contact-handle">{item.handle}</div>
                  <p className="contact-note">{item.note}</p>
                </div>
                <span className="contact-arrow" aria-hidden="true">
                  ↗
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
    </>
  );
}
